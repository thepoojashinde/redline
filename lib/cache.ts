import { AnalysisResultSchema, type AnalysisResult } from "./schema";
import type { DocumentTypeId } from "./types";

const CACHE_KEY_PREFIX = "redline:analysis:v1:";

export async function computeAnalysisCacheKey(
  docType: DocumentTypeId,
  text: string
): Promise<string | null> {
  if (
    typeof window === "undefined" ||
    !window.crypto ||
    !window.crypto.subtle
  ) {
    return null;
  }

  const payload = `${docType}:${text}`;
  const encoded = new TextEncoder().encode(payload);
  const hashBuffer = await window.crypto.subtle.digest("SHA-256", encoded);
  const hashHex = Array.from(new Uint8Array(hashBuffer))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");

  return `${CACHE_KEY_PREFIX}${hashHex}`;
}

export function readCachedAnalysis(cacheKey: string): AnalysisResult | null {
  if (typeof window === "undefined") return null;

  try {
    const raw = window.localStorage.getItem(cacheKey);
    if (!raw) return null;

    const parsed: unknown = JSON.parse(raw);
    const validated = AnalysisResultSchema.safeParse(parsed);
    if (!validated.success) {
      window.localStorage.removeItem(cacheKey);
      return null;
    }

    return validated.data;
  } catch {
    return null;
  }
}

export function writeCachedAnalysis(
  cacheKey: string,
  result: AnalysisResult
): void {
  if (typeof window === "undefined") return;

  try {
    window.localStorage.setItem(cacheKey, JSON.stringify(result));
  } catch {
    // Ignore storage quota or private-browsing access errors.
  }
}
