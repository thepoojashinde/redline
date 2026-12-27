import type { AnalysisResult, RiskFlag, RiskSeverity } from "./schema";

const DEFAULT_MAX_CHARS = 12_000;
const MIN_TRAILING_CHUNK_CHARS = 50;

const SEVERITY_RANK: Record<RiskSeverity, number> = {
  high: 0,
  medium: 1,
  low: 2,
};

function splitIntoSentences(paragraph: string): string[] {
  const sentences = paragraph
    .split(/(?<=[.!?])\s+/)
    .map((part) => part.trim())
    .filter((part) => part.length > 0);
  return sentences.length > 0 ? sentences : [paragraph];
}

function hardSplitLongSegment(segment: string, maxChars: number): string[] {
  const parts: string[] = [];
  let remaining = segment.trim();

  while (remaining.length > maxChars) {
    let splitAt = remaining.lastIndexOf(" ", maxChars);
    if (splitAt <= 0) {
      splitAt = maxChars;
    }
    parts.push(remaining.slice(0, splitAt).trim());
    remaining = remaining.slice(splitAt).trim();
  }

  if (remaining.length > 0) {
    parts.push(remaining);
  }

  return parts;
}

export function chunkText(
  text: string,
  maxChars: number = DEFAULT_MAX_CHARS
): string[] {
  const trimmed = text.trim();
  if (!trimmed) return [];
  if (trimmed.length <= maxChars) return [trimmed];

  const paragraphs = trimmed
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.trim())
    .filter((paragraph) => paragraph.length > 0);

  const atomicUnits: string[] = [];
  for (const paragraph of paragraphs) {
    if (paragraph.length <= maxChars) {
      atomicUnits.push(paragraph);
      continue;
    }

    const sentences = splitIntoSentences(paragraph);
    for (const sentence of sentences) {
      if (sentence.length <= maxChars) {
        atomicUnits.push(sentence);
      } else {
        atomicUnits.push(...hardSplitLongSegment(sentence, maxChars));
      }
    }
  }

  const chunks: string[] = [];
  let current = "";

  for (const unit of atomicUnits) {
    if (!current) {
      current = unit;
      continue;
    }

    const candidate = `${current}\n\n${unit}`;
    if (candidate.length <= maxChars) {
      current = candidate;
    } else {
      chunks.push(current);
      current = unit;
    }
  }

  if (current) {
    // Avoid sending an orphan trailing chunk shorter than /api/analyze's min length.
    if (
      chunks.length > 0 &&
      current.length < MIN_TRAILING_CHUNK_CHARS
    ) {
      chunks[chunks.length - 1] = `${chunks[chunks.length - 1]}\n\n${current}`;
    } else {
      chunks.push(current);
    }
  }

  return chunks;
}

function normalizeQuoteForDedup(quote: string): string {
  return quote
    .toLowerCase()
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function tokenJaccardSimilarity(a: string, b: string): number {
  const tokensA = new Set(a.split(" ").filter((token) => token.length > 1));
  const tokensB = new Set(b.split(" ").filter((token) => token.length > 1));
  if (tokensA.size === 0 || tokensB.size === 0) return 0;

  let intersection = 0;
  for (const token of tokensA) {
    if (tokensB.has(token)) intersection += 1;
  }

  const union = tokensA.size + tokensB.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

function areQuotesNearlyIdentical(first: string, second: string): boolean {
  const normA = normalizeQuoteForDedup(first);
  const normB = normalizeQuoteForDedup(second);
  if (!normA || !normB) return false;
  if (normA === normB) return true;

  const shorter = normA.length <= normB.length ? normA : normB;
  const longer = normA.length <= normB.length ? normB : normA;
  if (shorter.length >= 40 && longer.includes(shorter)) {
    return true;
  }

  return tokenJaccardSimilarity(normA, normB) >= 0.85;
}

function buildUnifiedSummary(
  results: AnalysisResult[],
  dedupedFlags: RiskFlag[],
  overallRisk: RiskSeverity
): string {
  if (results.length === 1) {
    return results[0].summary;
  }

  const highCount = dedupedFlags.filter((f) => f.severity === "high").length;
  const mediumCount = dedupedFlags.filter(
    (f) => f.severity === "medium"
  ).length;
  const lowCount = dedupedFlags.filter((f) => f.severity === "low").length;

  const breakdownParts: string[] = [];
  if (highCount > 0) breakdownParts.push(`${highCount} high`);
  if (mediumCount > 0) breakdownParts.push(`${mediumCount} medium`);
  if (lowCount > 0) breakdownParts.push(`${lowCount} low`);

  const overview =
    dedupedFlags.length === 0
      ? `Reviewed across ${results.length} sections and found no significant red flags.`
      : `Reviewed across ${results.length} sections and identified ${dedupedFlags.length} unique ${
          dedupedFlags.length === 1 ? "flag" : "flags"
        } (${breakdownParts.join(", ")}), giving this document a ${overallRisk} overall risk rating.`;

  // Pick the most informative lead sentence from the highest-risk chunk(s).
  const prioritized = [...results].sort(
    (a, b) => SEVERITY_RANK[a.overallRisk] - SEVERITY_RANK[b.overallRisk]
  );

  const highlights: string[] = [];
  for (const item of prioritized) {
    const firstSentence = item.summary.split(/(?<=[.!?])\s+/)[0]?.trim();
    if (!firstSentence) continue;
    const isDuplicate = highlights.some(
      (existing) =>
        normalizeQuoteForDedup(existing) ===
        normalizeQuoteForDedup(firstSentence)
    );
    if (!isDuplicate) {
      highlights.push(firstSentence);
    }
    if (highlights.length >= 2) break;
  }

  return [overview, ...highlights].join(" ");
}

export function mergeAnalysisResults(
  results: AnalysisResult[]
): AnalysisResult {
  if (results.length === 0) {
    return {
      summary: "No analysis results were returned.",
      overallRisk: "low",
      flags: [],
    };
  }

  if (results.length === 1) {
    const single = results[0];
    return {
      ...single,
      flags: single.flags.map((flag, index) => ({
        ...flag,
        id: flag.id || `flag-${index + 1}`,
      })),
    };
  }

  const allFlags = results.flatMap((result) => result.flags);
  const deduped: RiskFlag[] = [];

  for (const candidate of allFlags) {
    const matchIndex = deduped.findIndex((existing) =>
      areQuotesNearlyIdentical(existing.exactQuote, candidate.exactQuote)
    );

    if (matchIndex === -1) {
      deduped.push(candidate);
      continue;
    }

    const existing = deduped[matchIndex];
    const candidateHigherSeverity =
      SEVERITY_RANK[candidate.severity] < SEVERITY_RANK[existing.severity];
    const sameSeverityMoreDetailed =
      SEVERITY_RANK[candidate.severity] === SEVERITY_RANK[existing.severity] &&
      candidate.plainEnglish.length > existing.plainEnglish.length;

    if (candidateHigherSeverity || sameSeverityMoreDetailed) {
      deduped[matchIndex] = candidate;
    }
  }

  deduped.sort((a, b) => SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity]);

  const normalizedFlags: RiskFlag[] = deduped.map((flag, index) => ({
    ...flag,
    id: `flag-${index + 1}`,
  }));

  const overallRisk = results.reduce<RiskSeverity>(
    (highest, current) =>
      SEVERITY_RANK[current.overallRisk] < SEVERITY_RANK[highest]
        ? current.overallRisk
        : highest,
    "low"
  );

  const missingClauses: string[] = [];
  const seenMissing = new Set<string>();
  for (const result of results) {
    for (const clause of result.missingClauses ?? []) {
      const normalized = normalizeQuoteForDedup(clause);
      if (!normalized || seenMissing.has(normalized)) continue;
      seenMissing.add(normalized);
      missingClauses.push(clause.trim());
      if (missingClauses.length >= 5) break;
    }
    if (missingClauses.length >= 5) break;
  }

  const matchedRuleCounts = results
    .map((result) => result.matchedRulesCount)
    .filter((count): count is number => typeof count === "number");
  const matchedRulesCount =
    matchedRuleCounts.length > 0 ? Math.max(...matchedRuleCounts) : undefined;

  return {
    summary: buildUnifiedSummary(results, normalizedFlags, overallRisk),
    overallRisk,
    flags: normalizedFlags,
    ...(missingClauses.length > 0 ? { missingClauses } : {}),
    ...(matchedRulesCount !== undefined ? { matchedRulesCount } : {}),
  };
}
