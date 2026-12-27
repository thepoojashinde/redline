"use client";

import { useEffect, useMemo, useRef } from "react";
import type { RiskFlag, RiskSeverity } from "@/lib/schema";

interface DocumentViewerProps {
  text: string;
  flags: RiskFlag[];
  activeFlagId: string | null;
  activeScrollTick: number;
  replacements?: Record<string, string>;
  onSelectFlag: (flagId: string) => void;
  onEditText: () => void;
}

interface HighlightRange {
  start: number;
  end: number;
  flagId: string;
  severity: RiskSeverity;
}

type Segment =
  | { kind: "text"; value: string }
  | { kind: "highlight"; value: string; flagId: string; severity: RiskSeverity };

const SEVERITY_RANK: Record<RiskSeverity, number> = {
  high: 0,
  medium: 1,
  low: 2,
};

const HIGHLIGHT_STYLES: Record<RiskSeverity, { base: string; active: string }> =
  {
    high: {
      base: "bg-red-100/80 text-red-950 border-b border-red-400/80 hover:bg-red-200/70",
      active:
        "bg-red-200/95 text-red-950 ring-2 ring-red-500/70 ring-offset-1 border-b-transparent",
    },
    medium: {
      base: "bg-amber-100/85 text-amber-950 border-b border-amber-400/80 hover:bg-amber-200/75",
      active:
        "bg-amber-200/95 text-amber-950 ring-2 ring-amber-500/75 ring-offset-1 border-b-transparent",
    },
    low: {
      base: "bg-slate-200/75 text-slate-900 border-b border-slate-400/80 hover:bg-slate-300/60",
      active:
        "bg-slate-300/85 text-slate-950 ring-2 ring-slate-500/70 ring-offset-1 border-b-transparent",
    },
  };

function normalizeChar(ch: string): string {
  if (ch === "\u2018" || ch === "\u2019") return "'";
  if (ch === "\u201C" || ch === "\u201D") return '"';
  if (ch === "\u2013" || ch === "\u2014") return "-";
  return ch;
}

function buildNormalizedIndex(source: string): {
  normalized: string;
  starts: number[];
  ends: number[];
} {
  let normalized = "";
  const starts: number[] = [];
  const ends: number[] = [];

  let i = 0;
  while (i < source.length) {
    if (/\s/.test(source[i])) {
      const start = i;
      while (i < source.length && /\s/.test(source[i])) {
        i += 1;
      }
      if (normalized.length > 0 && i < source.length) {
        normalized += " ";
        starts.push(start);
        ends.push(i);
      }
    } else {
      normalized += normalizeChar(source[i]);
      starts.push(i);
      ends.push(i + 1);
      i += 1;
    }
  }

  return { normalized, starts, ends };
}

function normalizeQuery(query: string): string {
  return query
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/\s+/g, " ")
    .trim();
}

function unredactQuote(
  quote: string,
  replacements: Record<string, string>
): string {
  let restored = quote;
  for (const [placeholder, original] of Object.entries(replacements)) {
    if (restored.includes(placeholder)) {
      restored = restored.replaceAll(placeholder, original);
    }
  }
  return restored;
}

function findQuoteRanges(
  source: string,
  flags: RiskFlag[],
  replacements: Record<string, string>
): { segments: Segment[]; matchedFlagIds: Set<string> } {
  if (!source || flags.length === 0) {
    return {
      segments: source ? [{ kind: "text", value: source }] : [],
      matchedFlagIds: new Set(),
    };
  }

  const { normalized, starts, ends } = buildNormalizedIndex(source);
  const normalizedLower = normalized.toLowerCase();
  const candidates: HighlightRange[] = [];

  for (const flag of flags) {
    const rawQuotes = [flag.exactQuote];
    if (Object.keys(replacements).length > 0) {
      const restored = unredactQuote(flag.exactQuote, replacements);
      if (restored !== flag.exactQuote) {
        rawQuotes.push(restored);
      }
    }

    let foundStart = -1;
    let foundEnd = -1;

    for (const rawQuote of rawQuotes) {
      const query = normalizeQuery(rawQuote);
      if (!query) continue;

      let matchIdx = normalized.indexOf(query);
      if (matchIdx === -1) {
        matchIdx = normalizedLower.indexOf(query.toLowerCase());
      }

      if (matchIdx !== -1) {
        const lastIdx = matchIdx + query.length - 1;
        if (lastIdx < ends.length) {
          foundStart = starts[matchIdx];
          foundEnd = ends[lastIdx];
          break;
        }
      }
    }

    if (foundStart !== -1 && foundEnd > foundStart) {
      candidates.push({
        start: foundStart,
        end: foundEnd,
        flagId: flag.id,
        severity: flag.severity,
      });
    }
  }

  // Sort by severity priority first when resolving overlaps, then document order.
  candidates.sort((a, b) => {
    const sevDiff = SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity];
    if (sevDiff !== 0) return sevDiff;
    if (a.start !== b.start) return a.start - b.start;
    return b.end - a.end;
  });

  const accepted: HighlightRange[] = [];
  for (const candidate of candidates) {
    const overlaps = accepted.some(
      (existing) =>
        candidate.start < existing.end && candidate.end > existing.start
    );
    if (!overlaps) {
      accepted.push(candidate);
    }
  }

  accepted.sort((a, b) => a.start - b.start);
  const matchedFlagIds = new Set(accepted.map((range) => range.flagId));

  const segments: Segment[] = [];
  let cursor = 0;

  for (const range of accepted) {
    if (range.start > cursor) {
      segments.push({
        kind: "text",
        value: source.slice(cursor, range.start),
      });
    }
    segments.push({
      kind: "highlight",
      value: source.slice(range.start, range.end),
      flagId: range.flagId,
      severity: range.severity,
    });
    cursor = range.end;
  }

  if (cursor < source.length) {
    segments.push({ kind: "text", value: source.slice(cursor) });
  }

  return { segments, matchedFlagIds };
}

export function DocumentViewer({
  text,
  flags,
  activeFlagId,
  activeScrollTick,
  replacements = {},
  onSelectFlag,
  onEditText,
}: DocumentViewerProps) {
  const markRefs = useRef<Map<string, HTMLElement>>(new Map());

  const { segments, matchedFlagIds } = useMemo(
    () => findQuoteRanges(text, flags, replacements),
    [text, flags, replacements]
  );

  useEffect(() => {
    if (!activeFlagId) return;
    const target = markRefs.current.get(activeFlagId);
    if (!target) return;

    target.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [activeFlagId, activeScrollTick]);

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            3. Source Document
          </span>
          <span className="shrink-0 whitespace-nowrap rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-[10px] font-medium text-slate-500">
            {matchedFlagIds.size}/{flags.length} highlighted
          </span>
        </div>

        <button
          type="button"
          onClick={onEditText}
          className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-600 transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900"
        >
          <svg
            className="h-3 w-3"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M12 20h9" />
            <path d="M16.5 3.5a2.12 2.12 0 1 1 3 3L7 19l-4 1 1-4Z" />
          </svg>
          Edit text
        </button>
      </div>

      <div className="max-h-[420px] overflow-y-auto rounded-xl border border-slate-200 bg-slate-50/40 px-4 py-3.5 text-sm leading-relaxed text-slate-800 whitespace-pre-wrap break-words">
        {segments.map((segment, index) => {
          if (segment.kind === "text") {
            return <span key={`text-${index}`}>{segment.value}</span>;
          }

          const isActive = segment.flagId === activeFlagId;
          const style = HIGHLIGHT_STYLES[segment.severity];

          return (
            <mark
              key={`mark-${segment.flagId}-${index}`}
              ref={(node) => {
                if (node) {
                  markRefs.current.set(segment.flagId, node);
                } else {
                  markRefs.current.delete(segment.flagId);
                }
              }}
              onClick={() => onSelectFlag(segment.flagId)}
              role="button"
              tabIndex={0}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  onSelectFlag(segment.flagId);
                }
              }}
              className={`cursor-pointer rounded-[3px] px-0.5 transition-all duration-200 focus:outline-none ${
                isActive
                  ? `${style.active} animate-highlight-pulse`
                  : style.base
              }`}
              title="Click to jump to this risk card"
            >
              {segment.value}
            </mark>
          );
        })}
      </div>

      <p className="text-[11px] text-slate-400">
        Click any risk card to scroll to its exact clause, or click a highlight
        to focus its card.
      </p>
    </div>
  );
}
