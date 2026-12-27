"use client";

import { useMemo, useRef, useState, type ReactNode } from "react";
import { Eye, EyeOff, ShieldCheck } from "lucide-react";
import { DOCUMENT_TYPES, type DocumentTypeId } from "@/lib/types";
import type { AnalysisResult } from "@/lib/schema";
import {
  extractTextFromPdf,
  extractTextFromScannedPdf,
  type PdfExtractionResult,
  type ScannedPdfOcrProgress,
} from "@/lib/pdfParser";
import { extractTextFromImage } from "@/lib/ocrParser";
import {
  parseExtraMaskTerms,
  scrubPii,
  type PiiCounts,
} from "@/lib/piiScrubber";
import { chunkText, mergeAnalysisResults } from "@/lib/chunker";
import {
  computeAnalysisCacheKey,
  readCachedAnalysis,
  writeCachedAnalysis,
} from "@/lib/cache";
import { DocumentTypeSelector } from "./DocumentTypeSelector";
import { isImageFile, PdfDropzone } from "./PdfDropzone";
import { PasteTextArea } from "./PasteTextArea";
import { DocumentViewer } from "./DocumentViewer";
import { RiskEmptyState } from "./RiskEmptyState";
import { RiskResults } from "./RiskResults";

function formatPiiSummary(counts: PiiCounts): string {
  const parts: string[] = [];
  if (counts.emails > 0) {
    parts.push(`${counts.emails} ${counts.emails === 1 ? "email" : "emails"}`);
  }
  if (counts.phones > 0) {
    parts.push(`${counts.phones} ${counts.phones === 1 ? "phone" : "phones"}`);
  }
  if (counts.pans > 0) {
    parts.push(`${counts.pans} PAN`);
  }
  if (counts.aadhaars > 0) {
    parts.push(`${counts.aadhaars} Aadhaar`);
  }
  if (counts.ifscs > 0) {
    parts.push(`${counts.ifscs} IFSC`);
  }
  if (counts.ids > 0) {
    parts.push(`${counts.ids} ${counts.ids === 1 ? "ID" : "IDs"}`);
  }
  if (counts.names > 0) {
    parts.push(`${counts.names} ${counts.names === 1 ? "name" : "names"}`);
  }
  if (counts.addresses > 0) {
    parts.push(
      `${counts.addresses} ${counts.addresses === 1 ? "address" : "addresses"}`
    );
  }
  if (counts.custom > 0) {
    parts.push(`${counts.custom} custom`);
  }
  return parts.join(", ");
}

const SCRUB_TOKEN_SPLIT_REGEX =
  /(\[(?:EMAIL|PHONE|PAN|AADHAAR|IFSC|ID|NAME|ADDRESS|REDACTED)_\d+\])/g;
const SCRUB_TOKEN_TEST_REGEX =
  /^\[(?:EMAIL|PHONE|PAN|AADHAAR|IFSC|ID|NAME|ADDRESS|REDACTED)_\d+\]$/;

function renderScrubbedPreview(text: string): ReactNode[] {
  return text.split(SCRUB_TOKEN_SPLIT_REGEX).map((part, index) => {
    if (SCRUB_TOKEN_TEST_REGEX.test(part)) {
      return (
        <span
          key={`tok-${index}`}
          className="rounded bg-red-50 px-1 py-0.5 font-semibold text-red-700 ring-1 ring-inset ring-red-200/80"
        >
          {part}
        </span>
      );
    }
    return <span key={`txt-${index}`}>{part}</span>;
  });
}

export function RedlineWorkspace() {
  const [documentType, setDocumentType] =
    useState<DocumentTypeId>("rent-agreement");
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [isParsingPdf, setIsParsingPdf] = useState(false);
  const [pdfResult, setPdfResult] = useState<PdfExtractionResult | null>(null);
  const [pdfError, setPdfError] = useState<string | null>(null);
  const [pastedText, setPastedText] = useState("");
  const [textSourceLabel, setTextSourceLabel] = useState<string | null>(null);
  const [imageOcrProgress, setImageOcrProgress] = useState<number | null>(null);
  const [pdfOcrProgress, setPdfOcrProgress] =
    useState<ScannedPdfOcrProgress | null>(null);
  const [maskPii, setMaskPii] = useState(true);
  const [extraMaskInput, setExtraMaskInput] = useState("");
  const [showScrubbedPreview, setShowScrubbedPreview] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(
    null
  );
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [activeFlagId, setActiveFlagId] = useState<string | null>(null);
  const [activeScrollTick, setActiveScrollTick] = useState(0);
  const [isEditingText, setIsEditingText] = useState(true);
  const [chunkProgress, setChunkProgress] = useState<{
    current: number;
    total: number;
  } | null>(null);
  const [isFromCache, setIsFromCache] = useState(false);

  const parseRequestIdRef = useRef(0);

  const selectedOption =
    DOCUMENT_TYPES.find((item) => item.id === documentType) ??
    DOCUMENT_TYPES[0];

  const extraMaskTerms = useMemo(
    () => parseExtraMaskTerms(extraMaskInput),
    [extraMaskInput]
  );

  const scrubResult = useMemo(
    () => scrubPii(pastedText, { extraTerms: extraMaskTerms }),
    [pastedText, extraMaskTerms]
  );
  const totalPiiCount =
    scrubResult.counts.emails +
    scrubResult.counts.phones +
    scrubResult.counts.pans +
    scrubResult.counts.aadhaars +
    scrubResult.counts.ifscs +
    scrubResult.counts.ids +
    scrubResult.counts.names +
    scrubResult.counts.addresses +
    scrubResult.counts.custom;
  const piiSummary = formatPiiSummary(scrubResult.counts);

  const hasText = pastedText.trim().length > 0;
  const canAnalyze = hasText && !isParsingPdf && !isAnalyzing;
  const showDocumentViewer = Boolean(analysisResult && !isEditingText);

  const handleSelectFlag = (flagId: string) => {
    setActiveFlagId(flagId);
    setActiveScrollTick((tick) => tick + 1);
    if (analysisResult) {
      setIsEditingText(false);
    }
  };

  const resetAnalysis = () => {
    setAnalysisResult(null);
    setActiveFlagId(null);
    setIsEditingText(true);
    setChunkProgress(null);
    setIsFromCache(false);
  };

  const handleFileSelect = async (file: File | null) => {
    const requestId = parseRequestIdRef.current + 1;
    parseRequestIdRef.current = requestId;
    setAnalysisError(null);
    setPdfError(null);
    setPdfResult(null);
    setImageOcrProgress(null);
    setPdfOcrProgress(null);

    if (!file) {
      setUploadedFile(null);
      setIsParsingPdf(false);
      if (textSourceLabel !== null) {
        setPastedText("");
        setTextSourceLabel(null);
        resetAnalysis();
      }
      return;
    }

    setUploadedFile(file);
    setIsParsingPdf(true);

    if (isImageFile(file)) {
      setImageOcrProgress(0);
      try {
        const text = await extractTextFromImage(file, (progress) => {
          if (parseRequestIdRef.current !== requestId) return;
          setImageOcrProgress(progress);
        });
        if (parseRequestIdRef.current !== requestId) return;

        setPdfResult({
          text,
          pageCount: 1,
          charCount: text.length,
          isLikelyScanned: text.trim().length < 50,
        });

        if (text.length > 0) {
          setPastedText(text);
          setTextSourceLabel("Extracted via OCR");
          resetAnalysis();
        } else if (textSourceLabel !== null) {
          setPastedText("");
          setTextSourceLabel(null);
          resetAnalysis();
        }
      } catch {
        if (parseRequestIdRef.current !== requestId) return;
        setPdfError(
          "Could not extract text from this image. Try a clearer photo or paste the text below."
        );
      } finally {
        if (parseRequestIdRef.current === requestId) {
          setIsParsingPdf(false);
          setImageOcrProgress(null);
        }
      }
      return;
    }

    try {
      const result = await extractTextFromPdf(file);
      if (parseRequestIdRef.current !== requestId) return;

      setPdfResult(result);
      if (result.text.length > 0) {
        setPastedText(result.text);
        setTextSourceLabel("Extracted from PDF");
        resetAnalysis();
      } else if (textSourceLabel !== null) {
        setPastedText("");
        setTextSourceLabel(null);
        resetAnalysis();
      }
    } catch (error) {
      if (parseRequestIdRef.current !== requestId) return;

      const message =
        error instanceof Error && error.message.toLowerCase().includes("password")
          ? "This PDF is password-protected. Please unlock it or paste the text below."
          : "Could not read this PDF. It may be corrupted — try pasting the text below instead.";
      setPdfError(message);
    } finally {
      if (parseRequestIdRef.current === requestId) {
        setIsParsingPdf(false);
      }
    }
  };

  const handleRunScannedPdfOcr = async () => {
    if (!uploadedFile || isImageFile(uploadedFile) || isParsingPdf) return;

    const requestId = parseRequestIdRef.current + 1;
    parseRequestIdRef.current = requestId;
    setAnalysisError(null);
    setPdfError(null);
    setImageOcrProgress(null);
    setPdfOcrProgress({
      page: 1,
      totalPages: Math.min(pdfResult?.pageCount ?? 1, 5),
      pageProgress: 0,
      overallProgress: 0,
    });
    setIsParsingPdf(true);

    try {
      const result = await extractTextFromScannedPdf(
        uploadedFile,
        (progress) => {
          if (parseRequestIdRef.current !== requestId) return;
          setPdfOcrProgress(progress);
        }
      );
      if (parseRequestIdRef.current !== requestId) return;

      setPdfResult(result);
      if (result.text.length > 0) {
        setPastedText(result.text);
        setTextSourceLabel("Extracted via OCR");
        resetAnalysis();
      }
    } catch {
      if (parseRequestIdRef.current !== requestId) return;
      setPdfError(
        "OCR failed on this PDF. Try uploading clearer photos or pasting the text below."
      );
    } finally {
      if (parseRequestIdRef.current === requestId) {
        setIsParsingPdf(false);
        setPdfOcrProgress(null);
      }
    }
  };

  const handleTextChange = (nextText: string) => {
    setPastedText(nextText);
    setTextSourceLabel(null);
    setAnalysisError(null);
  };

  const runAnalysis = async (bypassCache: boolean) => {
    if (!canAnalyze) return;

    const textToSend = maskPii ? scrubResult.scrubbedText : pastedText;
    setIsAnalyzing(true);
    setAnalysisError(null);
    resetAnalysis();

    try {
      const cacheKey = await computeAnalysisCacheKey(documentType, textToSend);

      if (!bypassCache && cacheKey) {
        const cached = readCachedAnalysis(cacheKey);
        if (cached) {
          setAnalysisResult(cached);
          setIsFromCache(true);
          setIsEditingText(false);
          return;
        }
      }

      const chunks = chunkText(textToSend);
      if (chunks.length === 0) {
        setAnalysisError("Please provide contract text to analyze.");
        return;
      }

      const chunkResults: AnalysisResult[] = [];

      for (let i = 0; i < chunks.length; i += 1) {
        if (chunks.length > 1) {
          setChunkProgress({ current: i + 1, total: chunks.length });
        }

        const response = await fetch("/api/analyze", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            text: chunks[i],
            docType: documentType,
          }),
        });

        const payload = (await response.json().catch(() => null)) as
          | AnalysisResult
          | { error?: string }
          | null;

        if (!response.ok) {
          const message =
            payload && "error" in payload && typeof payload.error === "string"
              ? payload.error
              : `Analysis failed (HTTP ${response.status}). Please try again.`;
          setAnalysisError(
            chunks.length > 1 ? `Part ${i + 1} of ${chunks.length}: ${message}` : message
          );
          return;
        }

        if (
          !payload ||
          !("summary" in payload) ||
          !("overallRisk" in payload) ||
          !("flags" in payload)
        ) {
          setAnalysisError(
            "Received an unexpected response from the server. Please try again."
          );
          return;
        }

        chunkResults.push(payload);
      }

      const finalResult = mergeAnalysisResults(chunkResults);
      if (cacheKey) {
        writeCachedAnalysis(cacheKey, finalResult);
      }

      setAnalysisResult(finalResult);
      setIsFromCache(false);
      setIsEditingText(false);
    } catch {
      setAnalysisError(
        "Could not reach the analysis service. Check your connection and try again."
      );
    } finally {
      setIsAnalyzing(false);
      setChunkProgress(null);
    }
  };

  const handleAnalyze = () => {
    void runAnalysis(false);
  };

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
      <div className="mb-8 flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          Review before you sign
        </h1>
        <p className="text-sm text-slate-500">
          Select a contract type and upload a PDF or paste clauses to prepare a
          red-flag report.
        </p>
      </div>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12 lg:gap-8">
        <section
          aria-label="Document input"
          className="space-y-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs sm:p-6 lg:col-span-5"
        >
          <DocumentTypeSelector
            value={documentType}
            onChange={(nextType) => {
              setDocumentType(nextType);
              setAnalysisError(null);
              resetAnalysis();
            }}
          />

          <div className="h-px bg-slate-100" />

          <PdfDropzone
            file={uploadedFile}
            onFileSelect={handleFileSelect}
            isParsing={isParsingPdf}
            extractionResult={pdfResult}
            extractionError={pdfError}
            imageOcrProgress={imageOcrProgress}
            pdfOcrProgress={pdfOcrProgress}
            onRunScannedPdfOcr={() => void handleRunScannedPdfOcr()}
          />

          <div className="relative flex items-center justify-center">
            <div className="w-full border-t border-slate-100" />
            <span className="absolute bg-white px-2.5 text-[11px] font-medium uppercase tracking-wider text-slate-400">
              or
            </span>
          </div>

          {showDocumentViewer && analysisResult ? (
            <DocumentViewer
              text={pastedText}
              flags={analysisResult.flags}
              activeFlagId={activeFlagId}
              activeScrollTick={activeScrollTick}
              replacements={maskPii ? scrubResult.replacements : undefined}
              onSelectFlag={handleSelectFlag}
              onEditText={() => setIsEditingText(true)}
            />
          ) : (
            <PasteTextArea
              value={pastedText}
              onChange={handleTextChange}
              sourceLabel={textSourceLabel}
              onViewHighlights={
                analysisResult ? () => setIsEditingText(false) : undefined
              }
            />
          )}

          <div className="space-y-3 pt-1">
            <div className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5">
              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-start gap-2.5">
                  <svg
                    className={`mt-0.5 h-4 w-4 shrink-0 transition-colors ${
                      maskPii ? "text-red-600" : "text-slate-400"
                    }`}
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.9"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                    {maskPii && <path d="m9 12 2 2 4-4" />}
                  </svg>
                  <div className="min-w-0 space-y-1">
                    <label
                      htmlFor="mask-pii-toggle"
                      className="block cursor-pointer text-xs font-medium text-slate-800"
                    >
                      Mask personal info before analyzing
                    </label>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {totalPiiCount > 0 ? (
                        <span
                          className={`inline-flex items-center rounded-full border px-2 py-0.5 font-mono text-[10px] font-medium ${
                            maskPii
                              ? "border-red-200/80 bg-red-50 text-red-700"
                              : "border-amber-200 bg-amber-50 text-amber-800"
                          }`}
                        >
                          {piiSummary} {maskPii ? "masked" : "unmasked"}
                        </span>
                      ) : (
                        <span className="text-[11px] text-slate-400">
                          {maskPii
                            ? hasText
                              ? "No personal info detected"
                              : "Emails, phones, PAN, Aadhaar, IFSC, names & addresses"
                            : "Masking turned off"}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <button
                  id="mask-pii-toggle"
                  type="button"
                  role="switch"
                  aria-checked={maskPii}
                  onClick={() => {
                    setMaskPii((prev) => !prev);
                    setAnalysisError(null);
                  }}
                  className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500/40 focus-visible:ring-offset-1 ${
                    maskPii ? "bg-slate-900" : "bg-slate-200"
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`pointer-events-none inline-block h-4 w-4 rounded-full bg-white shadow-xs transition-transform ${
                      maskPii ? "translate-x-4" : "translate-x-0"
                    }`}
                  />
                </button>
              </div>

              {maskPii && (
                <div className="space-y-2 border-t border-slate-200/70 pt-2.5">
                  <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center">
                    <input
                      type="text"
                      value={extraMaskInput}
                      onChange={(event) => {
                        setExtraMaskInput(event.target.value);
                        setAnalysisError(null);
                      }}
                      placeholder="Extra words to mask (comma-separated)"
                      aria-label="Extra words to mask"
                      className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] text-slate-800 placeholder:text-slate-400 focus:border-red-400 focus:outline-none focus:ring-2 focus:ring-red-500/15"
                    />
                    {hasText && (
                      <button
                        type="button"
                        onClick={() =>
                          setShowScrubbedPreview((prev) => !prev)
                        }
                        className="inline-flex shrink-0 items-center justify-center gap-1 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-medium text-slate-600 transition-colors hover:border-slate-300 hover:text-slate-900"
                      >
                        {showScrubbedPreview ? (
                          <>
                            <EyeOff className="h-3 w-3" aria-hidden="true" />
                            <span>Hide preview</span>
                          </>
                        ) : (
                          <>
                            <Eye className="h-3 w-3" aria-hidden="true" />
                            <span>Preview scrubbed text</span>
                          </>
                        )}
                      </button>
                    )}
                  </div>

                  {showScrubbedPreview && hasText && (
                    <div className="max-h-48 overflow-y-auto whitespace-pre-wrap break-words rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-[11px] leading-relaxed text-slate-700">
                      {renderScrubbedPreview(scrubResult.scrubbedText)}
                    </div>
                  )}
                </div>
              )}
            </div>

            <p className="flex items-start gap-2 px-1 text-xs leading-relaxed text-slate-500">
              <ShieldCheck
                aria-hidden="true"
                className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400"
              />
              <span>
                PDFs are parsed locally in your browser and never stored by
                Redline. Scrubbed text is sent to the Gemini API for
                analysis—please avoid uploading highly confidential records.
              </span>
            </p>

            <button
              type="button"
              onClick={handleAnalyze}
              disabled={!canAnalyze}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-medium text-white transition-all hover:bg-red-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500/40 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
            >
              {isAnalyzing ? (
                <>
                  <svg
                    className="h-4 w-4 animate-spin"
                    viewBox="0 0 24 24"
                    fill="none"
                    aria-hidden="true"
                  >
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="3"
                    />
                    <path
                      className="opacity-90"
                      fill="currentColor"
                      d="M4 12a8 8 0 0 1 8-8v3a5 5 0 0 0-5 5H4z"
                    />
                  </svg>
                  <span>
                    {chunkProgress && chunkProgress.total > 1
                      ? `Analyzing part ${chunkProgress.current} of ${chunkProgress.total}...`
                      : "Analyzing Clauses..."}
                  </span>
                </>
              ) : (
                <>
                  <span>
                    {isParsingPdf
                      ? pdfOcrProgress !== null || imageOcrProgress !== null
                        ? "Running OCR..."
                        : "Extracting PDF..."
                      : "Analyze for Red Flags"}
                  </span>
                  {!isParsingPdf && (
                    <svg
                      className="h-4 w-4"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M5 12h14" />
                      <path d="m12 5 7 7-7 7" />
                    </svg>
                  )}
                </>
              )}
            </button>

            {analysisError && (
              <p
                role="alert"
                className="rounded-lg border border-red-200/90 bg-red-50/70 px-3 py-2 text-center text-xs font-medium text-red-700"
              >
                {analysisError}
              </p>
            )}
          </div>
        </section>

        <section
          aria-label="Analysis results"
          className="lg:sticky lg:top-24 lg:col-span-7"
        >
          {isAnalyzing || analysisResult ? (
            <RiskResults
              documentType={selectedOption}
              result={analysisResult}
              isLoading={isAnalyzing}
              chunkProgress={chunkProgress}
              isFromCache={isFromCache}
              onRerunFresh={() => void runAnalysis(true)}
              activeFlagId={activeFlagId}
              activeScrollTick={activeScrollTick}
              onSelectFlag={handleSelectFlag}
            />
          ) : (
            <RiskEmptyState documentType={selectedOption} hasInput={hasText} />
          )}
        </section>
      </div>
    </main>
  );
}
