export interface PiiCounts {
  emails: number;
  phones: number;
  ids: number;
}

export interface PiiScrubResult {
  scrubbedText: string;
  replacements: Record<string, string>;
  counts: PiiCounts;
}

const EMAIL_REGEX =
  /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g;

// PAN-like alphanumeric IDs: e.g. ABCDE1234F
const PAN_ID_REGEX = /\b[A-Z]{5}[0-9]{4}[A-Z]\b/g;

// 12-digit numeric IDs (e.g. Aadhaar): 1234 5678 9012, 1234-5678-9012, or 123456789012
// Excludes values preceded by "+" so "+919876543210" is handled as a phone number.
const NUMERIC_12_ID_REGEX =
  /(?<![+\d])(?:\d{4}[\s-]\d{4}[\s-]\d{4}|\d{12})(?!\d)/g;

// Indian & international phone numbers:
// - With +91 / 0 prefix (e.g. +91 98765 43210, +91-9876543210, 09876543210)
// - International +<cc> format (e.g. +1 (415) 555-0199, +44 20 7946 0958)
// - Standalone Indian 10-digit mobile (e.g. 9876543210, 98765 43210)
// - Formatted 10-digit numbers (e.g. (415) 555-0199, 415-555-0199)
const PHONE_REGEX =
  /(?<![A-Za-z0-9+])(?:\+91[\s-]?(?:\d{5}[\s-]?\d{5}|\d{4}[\s-]?\d{3}[\s-]?\d{3})|\+\d{1,3}[\s.-]?(?:\(\d{1,4}\)[\s.-]?)?(?:\d[\s.-]?){6,12}\d|0[6-9]\d{4}[\s-]?\d{5}|[6-9]\d{4}[\s-]?\d{5}|\(\d{3}\)[\s.-]?\d{3}[\s.-]?\d{4}|\d{3}[\s.-]\d{3}[\s.-]\d{4})(?![A-Za-z0-9])/g;

const PLACEHOLDER_PATTERN = /^\[(?:EMAIL|PHONE|ID)_\d+\]$/;

function createReplacer(
  prefix: "EMAIL" | "PHONE" | "ID",
  replacements: Record<string, string>,
  seen: Map<string, string>,
  onNew: () => void,
  normalizeKey: (raw: string) => string = (raw) => raw.trim()
) {
  let index = 0;

  return (match: string): string => {
    const trimmed = match.trim();
    if (PLACEHOLDER_PATTERN.test(trimmed)) return match;

    const key = `${prefix}:${normalizeKey(trimmed)}`;
    const existing = seen.get(key);
    if (existing) return existing;

    index += 1;
    const placeholder = `[${prefix}_${index}]`;
    seen.set(key, placeholder);
    replacements[placeholder] = trimmed;
    onNew();
    return placeholder;
  };
}

export function scrubPii(text: string): PiiScrubResult {
  if (!text) {
    return {
      scrubbedText: text,
      replacements: {},
      counts: { emails: 0, phones: 0, ids: 0 },
    };
  }

  const replacements: Record<string, string> = {};
  const seen = new Map<string, string>();
  const counts: PiiCounts = { emails: 0, phones: 0, ids: 0 };

  const replaceEmail = createReplacer(
    "EMAIL",
    replacements,
    seen,
    () => {
      counts.emails += 1;
    },
    (raw) => raw.toLowerCase()
  );

  const replaceId = createReplacer("ID", replacements, seen, () => {
    counts.ids += 1;
  });

  const replacePhone = createReplacer("PHONE", replacements, seen, () => {
    counts.phones += 1;
  });

  // 1. Emails first so local/domain characters are never matched as IDs or phones.
  let scrubbedText = text.replace(EMAIL_REGEX, replaceEmail);

  // 2. PAN-like alphanumeric IDs & 12-digit numeric IDs before phone numbers.
  scrubbedText = scrubbedText.replace(PAN_ID_REGEX, replaceId);
  scrubbedText = scrubbedText.replace(NUMERIC_12_ID_REGEX, replaceId);

  // 3. Phone numbers (guard digit count to avoid stray numeric sequences).
  scrubbedText = scrubbedText.replace(PHONE_REGEX, (match) => {
    const digitCount = match.replace(/\D/g, "").length;
    if (digitCount < 10 || digitCount > 15) {
      return match;
    }
    return replacePhone(match);
  });

  return {
    scrubbedText,
    replacements,
    counts,
  };
}
