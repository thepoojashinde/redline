"use client";

import { useRef, useState } from "react";
import { DOCUMENT_TYPES, type DocumentTypeId } from "@/lib/types";
import {
  extractTextFromPdf,
  type PdfExtractionResult,
} from "@/lib/pdfParser";
import { DocumentTypeSelector } from "./DocumentTypeSelector";
import { PdfDropzone } from "./PdfDropzone";
import { PasteTextArea } from "./PasteTextArea";
import { RiskEmptyState } from "./RiskEmptyState";

export function RedlineWorkspace() {
  const [documentType, setDocumentType] =
    useState<DocumentTypeId>("rent-agreement");
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [isParsingPdf, setIsParsingPdf] = useState(false);
  const [pdfResult, setPdfResult] = useState<PdfExtractionResult | null>(null);
  const [pdfError, setPdfError] = useState<string | null>(null);
  const [pastedText, setPastedText] = useState("");
  const [textFromPdf, setTextFromPdf] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const parseRequestIdRef = useRef(0);

  const selectedOption =
    DOCUMENT_TYPES.find((item) => item.id === documentType) ??
    DOCUMENT_TYPES[0];

  const hasText = pastedText.trim().length > 0;
  const canAnalyze = hasText && !isParsingPdf;

  const handleFileSelect = async (file: File | null) => {
    const requestId = parseRequestIdRef.current + 1;
    parseRequestIdRef.current = requestId;
    setNotice(null);
    setPdfError(null);
    setPdfResult(null);

    if (!file) {
      setUploadedFile(null);
      setIsParsingPdf(false);
      if (textFromPdf) {
        setPastedText("");
        setTextFromPdf(false);
      }
      return;
    }

    setUploadedFile(file);
    setIsParsingPdf(true);

    try {
      const result = await extractTextFromPdf(file);
      if (parseRequestIdRef.current !== requestId) return;

      setPdfResult(result);
      if (result.text.length > 0) {
        setPastedText(result.text);
        setTextFromPdf(true);
      } else if (textFromPdf) {
        setPastedText("");
        setTextFromPdf(false);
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

  const handleTextChange = (nextText: string) => {
    setPastedText(nextText);
    setTextFromPdf(false);
    setNotice(null);
  };

  const handleAnalyze = () => {
    if (!canAnalyze) return;
    setNotice(
      "UI preview ready — connect an analysis endpoint to populate risk cards here."
    );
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
              setNotice(null);
            }}
          />

          <div className="h-px bg-slate-100" />

          <PdfDropzone
            file={uploadedFile}
            onFileSelect={handleFileSelect}
            isParsing={isParsingPdf}
            extractionResult={pdfResult}
            extractionError={pdfError}
          />

          <div className="relative flex items-center justify-center">
            <div className="w-full border-t border-slate-100" />
            <span className="absolute bg-white px-2.5 text-[11px] font-medium uppercase tracking-wider text-slate-400">
              or
            </span>
          </div>

          <PasteTextArea
            value={pastedText}
            onChange={handleTextChange}
            sourceLabel={textFromPdf ? "Extracted from PDF" : null}
          />

          <div className="space-y-2.5 pt-1">
            <button
              type="button"
              onClick={handleAnalyze}
              disabled={!canAnalyze}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-medium text-white transition-all hover:bg-red-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500/40 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
            >
              <span>
                {isParsingPdf ? "Extracting PDF..." : "Analyze for Red Flags"}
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
            </button>

            {notice && (
              <p
                role="status"
                className="rounded-lg border border-red-200/80 bg-red-50/60 px-3 py-2 text-center text-xs text-red-700"
              >
                {notice}
              </p>
            )}
          </div>
        </section>

        <section
          aria-label="Analysis results"
          className="lg:sticky lg:top-24 lg:col-span-7"
        >
          <RiskEmptyState documentType={selectedOption} hasInput={hasText} />
        </section>
      </div>
    </main>
  );
}
