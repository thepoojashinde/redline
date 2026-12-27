export interface PiiCounts {
  emails: number;
  phones: number;
  pans: number;
  aadhaars: number;
  ifscs: number;
  ids: number;
  names: number;
  addresses: number;
  custom: number;
}

export interface PiiScrubOptions {
  extraTerms?: string[];
}

export interface PiiScrubResult {
  scrubbedText: string;
  replacements: Record<string, string>;
  counts: PiiCounts;
}

const EMAIL_REGEX =
  /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g;

// Indian PAN: ABCDE1234F
const PAN_REGEX = /\b[A-Z]{5}[0-9]{4}[A-Z]\b/g;

// Indian IFSC: SBIN0001234 (4 letters + literal 0 + 6 alphanumeric)
const IFSC_REGEX = /\b[A-Z]{4}0[A-Z0-9]{6}\b/g;

// Aadhaar: 12-digit numeric, spaced (XXXX XXXX XXXX), hyphenated, or unspaced.
// Skips numbers preceded by "+" (so "+919876543210" stays a phone number) or digits/currency.
const AADHAAR_REGEX =
  /(?<![+\d₹$])(?:\d{4}[\s-]\d{4}[\s-]\d{4}|\d{12})(?!\d)/g;

// Keyword-prefixed bank account & government/corporate IDs (preserves the label itself).
// Matches after: A/c, A/c No, Account No, Account Number, Acct No, UAN, Passport, Voter ID, EPIC, CIN, GSTIN, PF No, ESIC.
const KEYWORD_ID_REGEX =
  /(\b(?:A\/[cC](?:\s*(?:No\.?|Number|#))?|Account\s*(?:No\.?|Number|#)|Acct\.?\s*(?:No\.?|Number|#)|UAN(?:\s*(?:No\.?|Number))?|Passport(?:\s*(?:No\.?|Number))?|Voter\s*ID(?:\s*(?:No\.?|Number))?|EPIC(?:\s*(?:No\.?|Number))?|CIN(?:\s*(?:No\.?|Number))?|GSTIN(?:\s*(?:No\.?|Number))?|PF\s*(?:No\.?|Number)|ESIC(?:\s*(?:No\.?|Number)))\s*[:#\-]?\s*)([A-Z0-9][A-Z0-9\-/]{5,24})(?![A-Za-z0-9])/g;

// Indian & international phone numbers (excludes dates, currency, pin codes, and Aadhaar).
const PHONE_REGEX =
  /(?<![A-Za-z0-9+])(?:\+91[\s-]?(?:\d{5}[\s-]?\d{5}|\d{4}[\s-]?\d{3}[\s-]?\d{3})|\+\d{1,3}[\s.-]?(?:\(\d{1,4}\)[\s.-]?)?(?:\d[\s.-]?){6,12}\d|0[6-9]\d{4}[\s-]?\d{5}|[6-9]\d{4}[\s-]?\d{5}|\(\d{3}\)[\s.-]?\d{3}[\s.-]?\d{4}|\d{3}[\s.-]\d{3}[\s.-]\d{4})(?![A-Za-z0-9])/g;

// Honorifics & party labels — preserves the prefix and masks only the following personal name.
const NAME_STOPWORDS = new Set([
  "the",
  "this",
  "that",
  "shall",
  "must",
  "may",
  "will",
  "has",
  "have",
  "is",
  "are",
  "was",
  "were",
  "be",
  "been",
  "being",
  "and",
  "or",
  "of",
  "at",
  "in",
  "to",
  "for",
  "from",
  "with",
  "by",
  "as",
  "on",
  "not",
  "no",
  "any",
  "all",
  "each",
  "such",
  "hereby",
  "herein",
  "hereinafter",
  "whereas",
  "residing",
  "aged",
  "holding",
  "bearing",
  "son",
  "daughter",
  "wife",
  "who",
  "agrees",
  "acknowledges",
  "undertakes",
  "represented",
  "through",
  "acting",
  "email",
  "phone",
  "mobile",
  "address",
  "permanent",
  "present",
  "pan",
  "aadhaar",
  "ifsc",
  "sir",
  "madam",
  "all",
  "team",
]);

const NAME_AFTER_LABEL_REGEX =
  /(\b(?:(?:Landlord|Tenant|Lessor|Lessee|Employee|Candidate|Client|Contractor)\s*:[ \t]+(?:(?:Mr\.|Mrs\.|Ms\.|Smt\.|Dr\.|Shri)[ \t]+)?|(?:S\/o\.?|D\/o\.?|W\/o\.?)[ \t]+(?:(?:Mr\.|Mrs\.|Ms\.|Smt\.|Dr\.|Shri)[ \t]+)?|(?:Mr\.|Mrs\.|Ms\.|Smt\.|Dr\.|Shri|Dear)[ \t]+))([A-Z][A-Za-z'.-]*(?:[ \t]+(?!(?:and|or|of|at|in|to|for|with|by|as|on|who|shall|may|must|will|has|have|is|are|aged|residing|holding|bearing|hereinafter|herein|S\/o|D\/o|W\/o|son|daughter|wife|PAN|Aadhaar|IFSC|Phone|Mobile|Email|Address)\b)[A-Z][A-Za-z'.-]*){0,3})/g;

// Addresses following explicit address markers (keeps the marker label intact).
const LABELED_ADDRESS_REGEX =
  /(\b(?:residing\s+at|Permanent\s+Address\s*:|Present\s+Address\s*:|Address\s*:|Flat\s+No\.?|House\s+No\.?)[ \t]+)([^\n;]+?)(?=(?:\.(?:\s+(?:Hereinafter|The|This|AND|WHEREAS|It|In|If|All|Any|Either|Both|Party|Landlord|Tenant|Lessor|Lessee|Employee|Candidate|Client|Contractor|Monthly|Rent|Deposit|Notice|Lock-?in|Term|Email|Phone|Mobile|PAN|Aadhaar|IFSC|Contact|Bank|Account|A\/[cC]|Date|Effective|Signed|Witness)\b|\s*$)|;|\n|$))/gi;

// 6-digit Indian PIN code (starts 1–9).
const INDIAN_PIN_REGEX = /(?<![A-Za-z0-9₹$,.])([1-9]\d{5})(?![\d%])/g;
const CURRENCY_CONTEXT_REGEX = /(?:₹|\bRs\.?\s*|\bINR\s*|\$)\s*[1-9]\d{5}\b/i;
const ADDRESS_HINT_REGEX =
  /(?:,|\b(?:PIN|Pin\s*Code|Pincode|Road|Rd\.?|Street|St\.?|Lane|Avenue|Ave\.?|Nagar|Colony|Sector|Layout|Plot|Flat|House|Apt\.?|Apartment|Building|Bldg\.?|Tower|Floor|Block|Phase|Cross|Main|Marg|Vihar|Enclave|Puram|Extension|Bengaluru|Bangalore|Mumbai|Delhi|New\s+Delhi|Pune|Hyderabad|Chennai|Kolkata|Ahmedabad|Jaipur|Surat|Noida|Gurgaon|Gurugram|Kochi|Chandigarh|Indore|Lucknow|Bhopal|Thane|Navi\s+Mumbai)\b)/i;
const FINANCIAL_LINE_REGEX =
  /(?:₹|\bRs\.?|\bINR|\$|\b(?:salary|ctc|stipend|rent|deposit|penalty|liquidated|compensation|remuneration|bonus|fee|fees|damages|per\s+month|per\s+annum|p\.m\.|p\.a\.)\b)/i;

const EXISTING_PLACEHOLDER_REGEX =
  /^\[(?:EMAIL|PHONE|PAN|AADHAAR|IFSC|ID|NAME|ADDRESS|REDACTED)_\d+\]$/;

const CONTAINS_PLACEHOLDER_ONLY_REGEX =
  /^(?:\[(?:EMAIL|PHONE|PAN|AADHAAR|IFSC|ID|NAME|ADDRESS|REDACTED)_\d+\]\s*)+$/;

type PlaceholderPrefix =
  | "EMAIL"
  | "PHONE"
  | "PAN"
  | "AADHAAR"
  | "IFSC"
  | "ID"
  | "NAME"
  | "ADDRESS"
  | "REDACTED";

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function createReplacer(
  prefix: PlaceholderPrefix,
  replacements: Record<string, string>,
  seen: Map<string, string>,
  onNew: () => void,
  normalizeKey: (raw: string) => string = (raw) => raw.trim()
) {
  let index = 0;

  return (match: string): string => {
    const trimmed = match.trim();
    if (!trimmed || EXISTING_PLACEHOLDER_REGEX.test(trimmed)) return match;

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

function isLikelyPersonName(candidate: string): boolean {
  const cleaned = candidate.trim().replace(/[.,;:]+$/, "");
  if (!cleaned || cleaned.length < 2) return false;
  if (CONTAINS_PLACEHOLDER_ONLY_REGEX.test(cleaned)) return false;

  const words = cleaned.split(/\s+/);
  if (words.length === 0) return false;

  const firstLower = words[0].replace(/\.$/, "").toLowerCase();
  if (NAME_STOPWORDS.has(firstLower)) return false;

  // Reject single all-lowercase words or numeric strings.
  if (words.length === 1 && !/^[A-Z]/.test(words[0])) return false;
  if (/^\d+$/.test(cleaned)) return false;

  return true;
}

function isAddressLineWithPin(line: string): boolean {
  const trimmed = line.trim();
  if (!trimmed || trimmed.length < 8) return false;
  if (CONTAINS_PLACEHOLDER_ONLY_REGEX.test(trimmed)) return false;

  // Quick check: must contain a 6-digit Indian PIN not preceded by currency.
  INDIAN_PIN_REGEX.lastIndex = 0;
  const pinMatches = trimmed.match(INDIAN_PIN_REGEX);
  if (!pinMatches || pinMatches.length === 0) return false;

  if (CURRENCY_CONTEXT_REGEX.test(trimmed)) return false;

  // Skip pure financial rows (e.g. "Annual Rent: 120000") unless explicit address keywords appear.
  const hasAddressHint = ADDRESS_HINT_REGEX.test(trimmed);
  if (FINANCIAL_LINE_REGEX.test(trimmed) && !/\b(?:PIN|Pincode|Pin\s*Code|Road|Rd\.?|Street|Nagar|Colony|Sector|Layout|Flat|House|Plot|Tower|Building)\b/i.test(trimmed)) {
    return false;
  }

  return hasAddressHint;
}

export function parseExtraMaskTerms(input: string): string[] {
  return input
    .split(",")
    .map((term) => term.trim())
    .filter((term) => term.length >= 2);
}

export function scrubPii(
  text: string,
  options: PiiScrubOptions = {}
): PiiScrubResult {
  const emptyCounts: PiiCounts = {
    emails: 0,
    phones: 0,
    pans: 0,
    aadhaars: 0,
    ifscs: 0,
    ids: 0,
    names: 0,
    addresses: 0,
    custom: 0,
  };

  if (!text) {
    return {
      scrubbedText: text,
      replacements: {},
      counts: emptyCounts,
    };
  }

  const replacements: Record<string, string> = {};
  const seen = new Map<string, string>();
  const counts: PiiCounts = { ...emptyCounts };

  const replaceEmail = createReplacer(
    "EMAIL",
    replacements,
    seen,
    () => {
      counts.emails += 1;
    },
    (raw) => raw.toLowerCase()
  );

  const replacePan = createReplacer("PAN", replacements, seen, () => {
    counts.pans += 1;
  });

  const replaceIfsc = createReplacer("IFSC", replacements, seen, () => {
    counts.ifscs += 1;
  });

  const replaceAadhaar = createReplacer(
    "AADHAAR",
    replacements,
    seen,
    () => {
      counts.aadhaars += 1;
    },
    (raw) => raw.replace(/[\s-]/g, "")
  );

  const replaceId = createReplacer(
    "ID",
    replacements,
    seen,
    () => {
      counts.ids += 1;
    },
    (raw) => raw.toUpperCase()
  );

  const replacePhone = createReplacer("PHONE", replacements, seen, () => {
    counts.phones += 1;
  });

  const replaceName = createReplacer(
    "NAME",
    replacements,
    seen,
    () => {
      counts.names += 1;
    },
    (raw) => raw.replace(/\s+/g, " ").toLowerCase()
  );

  const replaceAddress = createReplacer(
    "ADDRESS",
    replacements,
    seen,
    () => {
      counts.addresses += 1;
    },
    (raw) => raw.replace(/\s+/g, " ").toLowerCase()
  );

  const replaceCustom = createReplacer(
    "REDACTED",
    replacements,
    seen,
    () => {
      counts.custom += 1;
    },
    (raw) => raw.replace(/\s+/g, " ").toLowerCase()
  );

  // 1. Emails first so local/domain characters are never matched by other patterns.
  let scrubbedText = text.replace(EMAIL_REGEX, replaceEmail);

  // 2. Structured Indian identifiers: PAN, IFSC.
  scrubbedText = scrubbedText.replace(PAN_REGEX, replacePan);
  scrubbedText = scrubbedText.replace(IFSC_REGEX, replaceIfsc);

  // 3. Keyword-prefixed bank account & statutory IDs BEFORE generic 12-digit Aadhaar
  // so e.g. "UAN: 100123456789" becomes "UAN: [ID_1]" instead of "[AADHAAR_1]".
  scrubbedText = scrubbedText.replace(
    KEYWORD_ID_REGEX,
    (fullMatch, prefix: string, value: string) => {
      if (EXISTING_PLACEHOLDER_REGEX.test(value.trim())) return fullMatch;
      // Avoid masking pure English words (must contain at least one digit).
      if (!/\d/.test(value)) return fullMatch;
      return `${prefix}${replaceId(value)}`;
    }
  );

  // 4. Aadhaar numbers (12-digit spaced/hyphenated/unspaced).
  scrubbedText = scrubbedText.replace(AADHAAR_REGEX, replaceAadhaar);

  // 4. Phone numbers (guard digit count to avoid stray numeric sequences).
  scrubbedText = scrubbedText.replace(PHONE_REGEX, (match) => {
    const digitCount = match.replace(/\D/g, "").length;
    if (digitCount < 10 || digitCount > 15) {
      return match;
    }
    return replacePhone(match);
  });

  // 5. Names following honorifics or party labels (keeps label/honorific intact).
  scrubbedText = scrubbedText.replace(
    NAME_AFTER_LABEL_REGEX,
    (fullMatch, prefix: string, rawName: string) => {
      if (!isLikelyPersonName(rawName)) return fullMatch;

      // Preserve trailing punctuation such as the period in "S. " only when not part of initial.
      const cleaned = rawName.trim();
      const masked = replaceName(cleaned);
      const trailingSpace = rawName.slice(rawName.trimEnd().length);
      return `${prefix}${masked}${trailingSpace}`;
    }
  );

  // 6. Labeled addresses (residing at, Address:, Permanent Address:, Present Address:, Flat No., House No.).
  scrubbedText = scrubbedText.replace(
    LABELED_ADDRESS_REGEX,
    (fullMatch, prefix: string, rawAddress: string) => {
      const cleaned = rawAddress.trim().replace(/[.,\s]+$/, "");
      if (
        cleaned.length < 3 ||
        CONTAINS_PLACEHOLDER_ONLY_REGEX.test(cleaned)
      ) {
        return fullMatch;
      }
      const trailingPunctMatch = rawAddress.match(/[.,\s]+$/);
      const trailing = trailingPunctMatch ? trailingPunctMatch[0] : "";
      return `${prefix}${replaceAddress(cleaned)}${trailing}`;
    }
  );

  // 7. Standalone lines containing a 6-digit Indian PIN code (not currency/financial rows).
  scrubbedText = scrubbedText
    .split("\n")
    .map((line) => {
      if (!isAddressLineWithPin(line)) return line;
      if (line.includes("[ADDRESS_")) return line;

      const leadingWs = line.match(/^\s*/)?.[0] ?? "";
      const trailingWs = line.match(/\s*$/)?.[0] ?? "";
      const content = line.trim();

      // If the line starts with a legal label like "Registered Office:" keep the label.
      const labelMatch = content.match(
        /^((?:Registered\s+Office|Office|Location|Premises|Property|Site|Billing\s+Address|Mailing\s+Address)\s*:\s*)(.+)$/i
      );
      if (labelMatch) {
        return `${leadingWs}${labelMatch[1]}${replaceAddress(labelMatch[2].trim())}${trailingWs}`;
      }

      return `${leadingWs}${replaceAddress(content)}${trailingWs}`;
    })
    .join("\n");

  // 8. User-supplied extra terms (comma-separated, longest first, case-insensitive).
  const normalizedTerms = Array.from(
    new Set(
      (options.extraTerms ?? [])
        .map((term) => term.trim())
        .filter((term) => term.length >= 2)
    )
  ).sort((a, b) => b.length - a.length);

  for (const term of normalizedTerms) {
    const escaped = escapeRegex(term);
    const startsWithWord = /^[A-Za-z0-9]/.test(term);
    const endsWithWord = /[A-Za-z0-9]$/.test(term);
    const pattern = new RegExp(
      `${startsWithWord ? "\\b" : ""}${escaped}${endsWithWord ? "\\b" : ""}`,
      "gi"
    );

    scrubbedText = scrubbedText.replace(pattern, (match) => {
      if (EXISTING_PLACEHOLDER_REGEX.test(match)) return match;
      return replaceCustom(match);
    });
  }

  return {
    scrubbedText,
    replacements,
    counts,
  };
}
