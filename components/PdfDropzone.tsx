"use client";

import { useRef, useState, type ChangeEvent, type DragEvent } from "react";
import {
  MAX_OCR_PAGES,
  type PdfExtractionResult,
  type ScannedPdfOcrProgress,
} from "@/lib/pdfParser";

interface PdfDropzoneProps {
  file: File | null;
  onFileSelect: (file: File | null) => void;
  isParsing: boolean;
  extractionResult: PdfExtractionResult | null;
  extractionError: string | null;
  imageOcrProgress: number | null;
  pdfOcrProgress: ScannedPdfOcrProgress | null;
  onRunScannedPdfOcr: () => void;
}

const MAX_FILE_SIZE_BYTES = 15 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = new Set(["image/png", "image/jpeg", "image/webp"]);
const ALLOWED_IMAGE_EXT = /\.(png|jpe?g|webp)$/i;

export function isImageFile(file: File): boolean {
  return ALLOWED_IMAGE_TYPES.has(file.type) || ALLOWED_IMAGE_EXT.test(file.name);
}

export function isPdfFile(file: File): boolean {
  return (
    file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf")
  );
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function PdfDropzone({
  file,
  onFileSelect,
  isParsing,
  extractionResult,
  extractionError,
  imageOcrProgress,
  pdfOcrProgress,
  onRunScannedPdfOcr,
}: PdfDropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  const validateAndSelect = (candidate: File | undefined) => {
    if (!candidate) return;

    if (!isPdfFile(candidate) && !isImageFile(candidate)) {
      setValidationError(
        "Please upload a PDF (.pdf) or photo (.jpg, .png, .webp)."
      );
      return;
    }

    if (candidate.size > MAX_FILE_SIZE_BYTES) {
      setValidationError("File exceeds the 15 MB limit.");
      return;
    }

    setValidationError(null);
    onFileSelect(candidate);
  };

  const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    if (!isDragging) setIsDragging(true);
  };

  const handleDragLeave = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    if (!event.currentTarget.contains(event.relatedTarget as Node)) {
      setIsDragging(false);
    }
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    setIsDragging(false);
    validateAndSelect(event.dataTransfer.files?.[0]);
  };

  const handleInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    validateAndSelect(event.target.files?.[0]);
    event.target.value = "";
  };

  const handleClear = () => {
    setValidationError(null);
    onFileSelect(null);
  };

  const displayError = validationError ?? extractionError;
  const fileIsImage = file ? isImageFile(file) : false;
  const activeOcrPercent =
    pdfOcrProgress !== null
      ? pdfOcrProgress.overallProgress
      : imageOcrProgress !== null
        ? imageOcrProgress
        : null;
  const showOcrProgressBar = isParsing && activeOcrPercent !== null;
  const ocrProgressLabel =
    pdfOcrProgress !== null
      ? `Scanning page ${pdfOcrProgress.page} of ${pdfOcrProgress.totalPages}... ${pdfOcrProgress.pageProgress}%`
      : imageOcrProgress !== null
        ? `Reading text from image... ${imageOcrProgress}%`
        : "";

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          2. Upload PDF or Photo
        </span>
        <span className="font-mono text-[11px] text-slate-400">
          PDF, JPG, PNG, WebP · 15 MB
        </span>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="application/pdf,image/png,image/jpeg,image/webp,.pdf,.png,.jpg,.jpeg,.webp"
        onChange={handleInputChange}
        className="sr-only"
        aria-label="Upload contract PDF or photo"
      />

      {file ? (
        <div className="space-y-2.5">
          <div
            className={`rounded-xl border bg-white px-4 py-3.5 shadow-2xs transition-colors ${
              extractionResult?.isLikelyScanned
                ? "border-amber-300"
                : extractionError
                  ? "border-red-200"
                  : "border-slate-200"
            }`}
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <div
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ring-1 ring-inset ${
                    isParsing
                      ? "bg-slate-50 text-slate-600 ring-slate-200"
                      : extractionResult?.isLikelyScanned
                        ? "bg-amber-50 text-amber-600 ring-amber-200/80"
                        : "bg-red-50 text-red-600 ring-red-200/70"
                  }`}
                >
                  {isParsing ? (
                    <svg
                      className="h-5 w-5 animate-spin"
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
                  ) : fileIsImage ? (
                    <svg
                      className="h-5 w-5"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.75"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <rect width="18" height="18" x="3" y="3" rx="2" ry="2" />
                      <circle cx="9" cy="9" r="2" />
                      <path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21" />
                    </svg>
                  ) : (
                    <svg
                      className="h-5 w-5"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.75"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                      <path d="M14 2v6h6" />
                      <path d="M8 15h8" />
                      <path d="M8 11h2" />
                    </svg>
                  )}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-slate-900">
                    {file.name}
                  </p>
                  {isParsing ? (
                    <p className="font-mono text-xs text-slate-500">
                      {formatFileSize(file.size)} ·{" "}
                      {showOcrProgressBar
                        ? ocrProgressLabel
                        : "Extracting text..."}
                    </p>
                  ) : extractionResult ? (
                    <p className="font-mono text-xs text-slate-500">
                      {formatFileSize(file.size)}
                      {!fileIsImage && (
                        <>
                          {" · "}
                          {extractionResult.pageCount}{" "}
                          {extractionResult.pageCount === 1 ? "page" : "pages"}
                        </>
                      )}
                      {" · "}
                      {extractionResult.charCount.toLocaleString()} chars
                      {extractionResult.ocrPagesScanned
                        ? extractionResult.pageCount >
                          extractionResult.ocrPagesScanned
                          ? ` · OCR (first ${extractionResult.ocrPagesScanned})`
                          : " · OCR"
                        : fileIsImage
                          ? " · OCR"
                          : ""}
                    </p>
                  ) : (
                    <p className="font-mono text-xs text-slate-500">
                      {formatFileSize(file.size)}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => inputRef.current?.click()}
                  disabled={isParsing}
                  className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Replace
                </button>
                <button
                  type="button"
                  onClick={handleClear}
                  aria-label="Remove uploaded file"
                  className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-red-50 hover:text-red-600"
                >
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
                    <path d="M18 6 6 18" />
                    <path d="m6 6 12 12" />
                  </svg>
                </button>
              </div>
            </div>

            {showOcrProgressBar && (
              <div
                className="mt-3 space-y-1.5"
                role="progressbar"
                aria-valuenow={activeOcrPercent}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label={ocrProgressLabel}
              >
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-red-600 transition-all duration-200"
                    style={{ width: `${Math.max(4, activeOcrPercent)}%` }}
                  />
                </div>
              </div>
            )}
          </div>

          {!isParsing && extractionResult?.isLikelyScanned && (
            <div
              role="alert"
              className="space-y-2.5 rounded-xl border border-amber-200 bg-amber-50/80 px-3.5 py-3 text-xs leading-relaxed text-amber-900"
            >
              <div className="flex items-start gap-2.5">
                <svg
                  className="mt-0.5 h-4 w-4 shrink-0 text-amber-600"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
                  <path d="M12 9v4" />
                  <path d="M12 17h.01" />
                </svg>
                <p>
                  {fileIsImage
                    ? "Very little readable text was detected in this photo. Try a clearer image or paste the text below."
                    : "This PDF looks like a scanned image with no selectable text. Try pasting the text below instead."}
                </p>
              </div>

              {!fileIsImage && !extractionResult.ocrPagesScanned && (
                <div className="flex flex-wrap items-center justify-between gap-2 pl-6">
                  <button
                    type="button"
                    onClick={onRunScannedPdfOcr}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-[11px] font-semibold text-amber-900 shadow-2xs transition-colors hover:border-amber-400 hover:bg-amber-100/70"
                  >
                    <svg
                      className="h-3.5 w-3.5 text-amber-700"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M3 7V5a2 2 0 0 1 2-2h2" />
                      <path d="M17 3h2a2 2 0 0 1 2 2v2" />
                      <path d="M21 17v2a2 2 0 0 1-2 2h-2" />
                      <path d="M7 21H5a2 2 0 0 1-2-2v-2" />
                      <path d="M7 12h10" />
                    </svg>
                    Run OCR on this scanned PDF
                  </button>
                  {extractionResult.pageCount > MAX_OCR_PAGES && (
                    <span className="text-[11px] text-amber-800/80">
                      First {MAX_OCR_PAGES} of {extractionResult.pageCount}{" "}
                      pages
                    </span>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      ) : (
        <div
          role="button"
          tabIndex={0}
          onClick={() => inputRef.current?.click()}
          onKeyDown={(event) => {
            if (event.key === "Enter" || event.key === " ") {
              event.preventDefault();
              inputRef.current?.click();
            }
          }}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={`group flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed px-6 py-8 text-center transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500/40 focus-visible:ring-offset-1 ${
            isDragging
              ? "border-red-500 bg-red-50/60"
              : "border-slate-300 bg-slate-50/60 hover:border-slate-400 hover:bg-white"
          }`}
        >
          <div
            className={`mb-3 flex h-10 w-10 items-center justify-center rounded-full border transition-colors ${
              isDragging
                ? "border-red-200 bg-white text-red-600"
                : "border-slate-200 bg-white text-slate-500 group-hover:border-red-200 group-hover:text-red-600"
            }`}
          >
            <svg
              className="h-5 w-5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="17 8 12 3 7 8" />
              <line x1="12" x2="12" y1="3" y2="15" />
            </svg>
          </div>
          <p className="text-sm font-medium text-slate-800">
            Drop a PDF or photo here, or{" "}
            <span className="text-red-600 underline decoration-red-200 underline-offset-2 group-hover:decoration-red-500">
              browse
            </span>
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Parsed locally with PDF.js &amp; OCR — never leaves your browser
          </p>
        </div>
      )}

      {displayError && (
        <p role="alert" className="text-xs font-medium text-red-600">
          {displayError}
        </p>
      )}
    </div>
  );
}
