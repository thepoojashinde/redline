import { retrieveRelevantRules } from "../lib/clausePlaybook";
import { SAMPLE_CONTRACTS } from "../evals/sampleContracts";

interface EvalRow {
  id: string;
  docType: string;
  expected: number;
  hits: number;
  recall: string;
  retrieved: number;
  missed: string;
}

function padRight(value: string, width: number): string {
  return value.length >= width
    ? value
    : value + " ".repeat(width - value.length);
}

function run() {
  const MAX_RULES = 8;
  const rows: EvalRow[] = [];
  let totalExpected = 0;
  let totalHits = 0;

  for (const sample of SAMPLE_CONTRACTS) {
    const matchedRules = retrieveRelevantRules(
      sample.text,
      MAX_RULES,
      sample.docType
    );
    const matchedIds = new Set(matchedRules.map((rule) => rule.id));
    const matchedCategories = new Set(
      matchedRules.map((rule) => rule.category.toLowerCase())
    );

    const missed: string[] = [];
    let hits = 0;

    for (let i = 0; i < sample.expectedRuleIds.length; i += 1) {
      const expectedId = sample.expectedRuleIds[i];
      const expectedCategory = sample.expectedCategories[i];
      const found =
        matchedIds.has(expectedId) ||
        matchedCategories.has(expectedCategory.toLowerCase());

      if (found) {
        hits += 1;
      } else {
        missed.push(expectedCategory);
      }
    }

    const expected = sample.expectedRuleIds.length;
    totalExpected += expected;
    totalHits += hits;

    const recallPct =
      expected === 0 ? 100 : Math.round((hits / expected) * 100);

    rows.push({
      id: sample.id,
      docType: sample.docType,
      expected,
      hits,
      recall: `${recallPct}%`,
      retrieved: matchedRules.length,
      missed: missed.length === 0 ? "—" : missed.join(", "),
    });
  }

  const headers = {
    id: "Contract ID",
    docType: "Doc Type",
    score: "Hits/Exp",
    recall: "Recall",
    retrieved: "Top-K",
    missed: "Missed Categories",
  };

  const idW = Math.max(headers.id.length, ...rows.map((r) => r.id.length));
  const typeW = Math.max(
    headers.docType.length,
    ...rows.map((r) => r.docType.length)
  );
  const scoreW = Math.max(headers.score.length, 8);
  const recallW = Math.max(headers.recall.length, 6);
  const retW = Math.max(headers.retrieved.length, 5);
  const missedW = Math.max(
    headers.missed.length,
    ...rows.map((r) => r.missed.length)
  );

  const separator = [
    "-".repeat(idW),
    "-".repeat(typeW),
    "-".repeat(scoreW),
    "-".repeat(recallW),
    "-".repeat(retW),
    "-".repeat(missedW),
  ].join("-+-");

  console.log(`\nRedline Playbook Retrieval Eval (top-${MAX_RULES} rules per contract)\n`);
  console.log(
    [
      padRight(headers.id, idW),
      padRight(headers.docType, typeW),
      padRight(headers.score, scoreW),
      padRight(headers.recall, recallW),
      padRight(headers.retrieved, retW),
      padRight(headers.missed, missedW),
    ].join(" | ")
  );
  console.log(separator);

  for (const row of rows) {
    console.log(
      [
        padRight(row.id, idW),
        padRight(row.docType, typeW),
        padRight(`${row.hits}/${row.expected}`, scoreW),
        padRight(row.recall, recallW),
        padRight(String(row.retrieved), retW),
        padRight(row.missed, missedW),
      ].join(" | ")
    );
  }

  console.log(separator);

  const overallRecall =
    totalExpected === 0 ? 100 : (totalHits / totalExpected) * 100;
  const perfectContracts = rows.filter((r) => r.hits === r.expected).length;

  console.log(
    `Overall Recall / Hit Rate : ${totalHits}/${totalExpected} (${overallRecall.toFixed(1)}%)`
  );
  console.log(
    `Full-Recall Contracts     : ${perfectContracts}/${rows.length}\n`
  );

  if (totalHits < totalExpected) {
    process.exitCode = 1;
  }
}

run();
