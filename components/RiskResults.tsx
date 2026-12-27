"use client";

import { useEffect, useRef, useState } from "react";
import type {
  AnalysisResult,
  NegotiateResponse,
  NegotiateTone,
  RiskFlag,
  RiskSeverity,
} from "@/lib/schema";
import type { DocumentTypeOption } from "@/lib/types";

interface ChunkProgress {
  current: number;
  total: number;
}

interface RiskResultsProps {
  documentType: DocumentTypeOption;
  result: AnalysisResult | null;
  isLoading: boolean;
  chunkProgress?: ChunkProgress | null;
  isFromCache?: boolean;
  onRerunFresh?: () => void;
  activeFlagId: string | null;
  activeScrollTick: number;
  onSelectFlag: (flagId: string) => void;
}

interface FlagEmailState {
  tone: NegotiateTone;
  isOpen: boolean;
  isDrafting: boolean;
  error: string | null;
  drafts: Partial<Record<NegotiateTone, NegotiateResponse>>;
}

const DEFAULT_EMAIL_STATE: FlagEmailState = {
  tone: "polite",
  isOpen: false,
  isDrafting: false,
  error: null,
  drafts: {},
};

const SEVERITY_STYLES: Record<
  RiskSeverity,
  {
    label: string;
    badge: string;
    dot: string;
    borderLeft: string;
    activeRing: string;
    quoteBorder: string;
    quoteBg: string;
  }
> = {
  high: {
    label: "High risk",
    badge: "border-red-200 bg-red-50 text-red-700",
    dot: "bg-red-600",
    borderLeft: "border-l-red-500",
    activeRing: "border-red-300 ring-2 ring-red-500/25 shadow-sm",
    quoteBorder: "border-l-red-300",
    quoteBg: "bg-red-50/40",
  },
  medium: {
    label: "Medium risk",
    badge: "border-amber-200 bg-amber-50 text-amber-800",
    dot: "bg-amber-500",
    borderLeft: "border-l-amber-400",
    activeRing: "border-amber-300 ring-2 ring-amber-500/25 shadow-sm",
    quoteBorder: "border-l-amber-300",
    quoteBg: "bg-amber-50/40",
  },
  low: {
    label: "Low risk",
    badge: "border-slate-200 bg-slate-100 text-slate-700",
    dot: "bg-slate-400",
    borderLeft: "border-l-slate-300",
    activeRing: "border-slate-300 ring-2 ring-slate-400/30 shadow-sm",
    quoteBorder: "border-l-slate-300",
    quoteBg: "bg-slate-50/80",
  },
};

const OVERALL_BANNER_STYLES: Record<RiskSeverity, string> = {
  high: "border-red-200/90 bg-red-50/50",
  medium: "border-amber-200/90 bg-amber-50/50",
  low: "border-emerald-200/90 bg-emerald-50/40",
};

const SEVERITY_ORDER: Record<RiskSeverity, number> = {
  high: 0,
  medium: 1,
  low: 2,
};

export function RiskResults({
  documentType,
  result,
  isLoading,
  chunkProgress,
  isFromCache = false,
  onRerunFresh,
  activeFlagId,
  activeScrollTick,
  onSelectFlag,
}: RiskResultsProps) {
  const cardRefs = useRef<Map<string, HTMLElement>>(new Map());
  const copyTimerRef = useRef<number | null>(null);
  const [emailStates, setEmailStates] = useState<
    Record<string, FlagEmailState>
  >({});
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!activeFlagId) return;
    const node = cardRefs.current.get(activeFlagId);
    if (!node) return;
    node.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [activeFlagId, activeScrollTick]);

  const flagCount = result?.flags.length ?? 0;
  const sortedFlags = result
    ? [...result.flags].sort(
        (a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity]
      )
    : [];

  const getEmailState = (flagId: string): FlagEmailState =>
    emailStates[flagId] ?? DEFAULT_EMAIL_STATE;

  const updateEmailState = (
    flagId: string,
    updater: (current: FlagEmailState) => FlagEmailState
  ) => {
    setEmailStates((prev) => ({
      ...prev,
      [flagId]: updater(prev[flagId] ?? DEFAULT_EMAIL_STATE),
    }));
  };

  const handleToneChange = (flagId: string, tone: NegotiateTone) => {
    updateEmailState(flagId, (current) => ({
      ...current,
      tone,
      error: null,
    }));
  };

  const handleDraftEmail = async (flag: RiskFlag) => {
    const current = getEmailState(flag.id);
    const tone = current.tone;

    updateEmailState(flag.id, (prev) => ({
      ...prev,
      isOpen: true,
      isDrafting: true,
      error: null,
    }));

    try {
      const response = await fetch("/api/negotiate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          docType: documentType.id,
          exactQuote: flag.exactQuote,
          plainEnglish: flag.plainEnglish,
          negotiationTip: flag.negotiationTip,
          tone,
        }),
      });

      const payload = (await response.json().catch(() => null)) as
        | NegotiateResponse
        | { error?: string }
        | null;

      if (!response.ok) {
        const message =
          payload && "error" in payload && typeof payload.error === "string"
            ? payload.error
            : `Failed to draft email (HTTP ${response.status}).`;
        updateEmailState(flag.id, (prev) => ({
          ...prev,
          isDrafting: false,
          error: message,
        }));
        return;
      }

      if (!payload || !("subject" in payload) || !("body" in payload)) {
        updateEmailState(flag.id, (prev) => ({
          ...prev,
          isDrafting: false,
          error: "Received an unexpected draft format. Please try again.",
        }));
        return;
      }

      updateEmailState(flag.id, (prev) => ({
        ...prev,
        isDrafting: false,
        error: null,
        drafts: {
          ...prev.drafts,
          [tone]: payload,
        },
      }));
    } catch {
      updateEmailState(flag.id, (prev) => ({
        ...prev,
        isDrafting: false,
        error: "Could not reach the email drafting service. Try again.",
      }));
    }
  };

  const handleCopyEmail = async (
    flagId: string,
    tone: NegotiateTone,
    draft: NegotiateResponse
  ) => {
    const formatted = `Subject: ${draft.subject}\n\n${draft.body}`;
    try {
      await navigator.clipboard.writeText(formatted);
      const key = `${flagId}:${tone}`;
      setCopiedKey(key);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => {
        setCopiedKey(null);
      }, 2000);
    } catch {
      updateEmailState(flagId, (prev) => ({
        ...prev,
        error: "Clipboard access failed — please copy the text manually.",
      }));
    }
  };

  return (
    <div className="flex min-h-[520px] flex-col rounded-2xl border border-slate-200 bg-white shadow-2xs">
      <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
        <div className="flex items-center gap-2.5">
          <h2 className="text-sm font-semibold text-slate-900">
            Risk Analysis
          </h2>
          {isLoading ? (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 font-mono text-[11px] font-medium text-slate-500">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-red-500" />
              {chunkProgress && chunkProgress.total > 1
                ? `Analyzing part ${chunkProgress.current} of ${chunkProgress.total}...`
                : "Scanning..."}
            </span>
          ) : (
            <span className="rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-[11px] font-medium text-slate-600">
              {flagCount} {flagCount === 1 ? "flag" : "flags"}
            </span>
          )}
        </div>

        <span className="text-xs font-medium text-slate-500">
          {documentType.label}
        </span>
      </div>

      {isLoading ? (
        <div className="flex-1 space-y-4 p-6" aria-busy="true" aria-live="polite">
          {chunkProgress && chunkProgress.total > 1 && (
            <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/80 px-4 py-3">
              <div className="flex items-center justify-between text-xs font-medium text-slate-700">
                <span>
                  Analyzing part {chunkProgress.current} of{" "}
                  {chunkProgress.total}...
                </span>
                <span className="font-mono text-[11px] text-slate-500">
                  {Math.round(
                    ((chunkProgress.current - 1) / chunkProgress.total) * 100
                  )}
                  %
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                <div
                  className="h-full rounded-full bg-red-600 transition-all duration-300"
                  style={{
                    width: `${Math.max(
                      8,
                      Math.round(
                        (chunkProgress.current / chunkProgress.total) * 100
                      )
                    )}%`,
                  }}
                />
              </div>
            </div>
          )}

          <div className="animate-pulse rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            <div className="flex items-center gap-2">
              <div className="h-5 w-20 rounded-full bg-slate-200" />
              <div className="h-3 w-28 rounded bg-slate-200/80" />
            </div>
            <div className="mt-3 h-3 w-full rounded bg-slate-200/70" />
            <div className="mt-2 h-3 w-5/6 rounded bg-slate-200/60" />
          </div>

          {[0, 1, 2].map((index) => (
            <div
              key={index}
              className="animate-pulse rounded-xl border border-slate-200 border-l-4 border-l-slate-200 p-4"
            >
              <div className="flex items-center gap-2">
                <div className="h-5 w-16 rounded-full bg-slate-200" />
                <div className="h-3.5 w-36 rounded bg-slate-200/80" />
              </div>
              <div className="mt-3 h-10 rounded-lg bg-slate-100" />
              <div className="mt-3 h-3 w-11/12 rounded bg-slate-200/60" />
              <div className="mt-2 h-3 w-3/4 rounded bg-slate-200/50" />
            </div>
          ))}
        </div>
      ) : result ? (
        <div className="flex-1 space-y-5 p-6">
          {isFromCache && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/80 px-3.5 py-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-600">
                <svg
                  className="h-3.5 w-3.5 text-emerald-600"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z" />
                </svg>
                Loaded from local cache · 0 API calls used
              </span>
              {onRerunFresh && (
                <button
                  type="button"
                  onClick={onRerunFresh}
                  className="shrink-0 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-700"
                >
                  Re-run fresh
                </button>
              )}
            </div>
          )}

          <div
            className={`rounded-xl border p-4 ${OVERALL_BANNER_STYLES[result.overallRisk]}`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-600">
                Overall Assessment
              </span>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${SEVERITY_STYLES[result.overallRisk].badge}`}
              >
                <span
                  aria-hidden="true"
                  className={`h-1.5 w-1.5 rounded-full ${SEVERITY_STYLES[result.overallRisk].dot}`}
                />
                {SEVERITY_STYLES[result.overallRisk].label}
              </span>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-slate-800">
              {result.summary}
            </p>
            {typeof result.matchedRulesCount === "number" &&
              result.matchedRulesCount > 0 && (
                <div className="mt-3 flex items-center">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200/90 bg-white/80 px-2.5 py-0.5 text-[11px] font-medium text-slate-600">
                    <svg
                      className="h-3 w-3 text-slate-400"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20" />
                    </svg>
                    Grounded against {result.matchedRulesCount} contract{" "}
                    {result.matchedRulesCount === 1
                      ? "benchmark"
                      : "benchmarks"}
                  </span>
                </div>
              )}
          </div>

          {sortedFlags.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-slate-50/60 px-5 py-10 text-center">
              <p className="text-sm font-semibold text-slate-900">
                No major red flags detected
              </p>
              <p className="mt-1 text-xs leading-relaxed text-slate-500">
                This text appears relatively balanced for a{" "}
                {documentType.label.toLowerCase()}. Still review specific
                numbers, dates, and deliverables before signing.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {sortedFlags.map((flag) => {
                const style = SEVERITY_STYLES[flag.severity];
                const isActive = flag.id === activeFlagId;
                const canNegotiate =
                  flag.severity === "high" || flag.severity === "medium";
                const emailState = getEmailState(flag.id);
                const activeDraft = emailState.drafts[emailState.tone];
                const isCopied = copiedKey === `${flag.id}:${emailState.tone}`;

                return (
                  <article
                    key={flag.id}
                    ref={(node) => {
                      if (node) {
                        cardRefs.current.set(flag.id, node);
                      } else {
                        cardRefs.current.delete(flag.id);
                      }
                    }}
                    onClick={() => onSelectFlag(flag.id)}
                    className={`cursor-pointer rounded-xl border border-l-4 bg-white p-4 transition-all ${style.borderLeft} ${
                      isActive
                        ? style.activeRing
                        : "border-slate-200 shadow-2xs hover:border-slate-300"
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${style.badge}`}
                        >
                          <span
                            aria-hidden="true"
                            className={`h-1.5 w-1.5 rounded-full ${style.dot}`}
                          />
                          {style.label}
                        </span>
                        <h3 className="text-sm font-semibold text-slate-900">
                          {flag.category}
                        </h3>
                      </div>

                      <span className="text-[11px] text-slate-400">
                        {isActive ? "Highlighted in source" : "Locate in text"}
                      </span>
                    </div>

                    <blockquote
                      className={`mt-3 rounded-r-lg border-l-2 px-3 py-2 font-mono text-xs leading-relaxed text-slate-700 ${style.quoteBorder} ${style.quoteBg}`}
                    >
                      &ldquo;{flag.exactQuote}&rdquo;
                    </blockquote>

                    <dl className="mt-3.5 space-y-2.5 text-xs leading-relaxed">
                      <div>
                        <dt className="font-semibold text-slate-900">
                          Plain English
                        </dt>
                        <dd className="mt-0.5 text-slate-600">
                          {flag.plainEnglish}
                        </dd>
                      </div>
                      <div>
                        <dt className="font-semibold text-slate-900">
                          Why it&apos;s unusual
                        </dt>
                        <dd className="mt-0.5 text-slate-600">
                          {flag.whyUnusual}
                        </dd>
                      </div>
                      <div className="rounded-lg border border-slate-100 bg-slate-50/80 px-3 py-2">
                        <dt className="font-semibold text-slate-900">
                          Negotiation tip
                        </dt>
                        <dd className="mt-0.5 text-slate-700">
                          {flag.negotiationTip}
                        </dd>
                      </div>
                    </dl>

                    {canNegotiate && (
                      <div
                        className="mt-3.5 border-t border-slate-100 pt-3"
                        onClick={(event) => event.stopPropagation()}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div
                            role="group"
                            aria-label="Email tone"
                            className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5"
                          >
                            {(["polite", "firm"] as const).map((tone) => {
                              const selected = emailState.tone === tone;
                              return (
                                <button
                                  key={tone}
                                  type="button"
                                  aria-pressed={selected}
                                  onClick={() =>
                                    handleToneChange(flag.id, tone)
                                  }
                                  className={`rounded-md px-2.5 py-1 text-[11px] font-medium capitalize transition-colors ${
                                    selected
                                      ? "bg-white text-slate-900 shadow-2xs ring-1 ring-slate-200/80"
                                      : "text-slate-500 hover:text-slate-800"
                                  }`}
                                >
                                  {tone}
                                </button>
                              );
                            })}
                          </div>

                          <div className="flex items-center gap-2">
                            {emailState.isOpen && (
                              <button
                                type="button"
                                onClick={() =>
                                  updateEmailState(flag.id, (prev) => ({
                                    ...prev,
                                    isOpen: false,
                                  }))
                                }
                                className="rounded-lg px-2 py-1.5 text-[11px] font-medium text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800"
                              >
                                Hide
                              </button>
                            )}
                            <button
                              type="button"
                              disabled={emailState.isDrafting}
                              onClick={() => handleDraftEmail(flag)}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-900 px-3 py-1.5 text-[11px] font-medium text-white transition-colors hover:border-red-600 hover:bg-red-600 disabled:cursor-not-allowed disabled:opacity-60"
                            >
                              {emailState.isDrafting ? (
                                <>
                                  <svg
                                    className="h-3 w-3 animate-spin"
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
                                  <span>Drafting...</span>
                                </>
                              ) : (
                                <>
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
                                    <rect
                                      width="20"
                                      height="16"
                                      x="2"
                                      y="4"
                                      rx="2"
                                    />
                                    <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
                                  </svg>
                                  <span>
                                    {activeDraft
                                      ? `Regenerate (${emailState.tone})`
                                      : "Draft Negotiation Email"}
                                  </span>
                                </>
                              )}
                            </button>
                          </div>
                        </div>

                        {emailState.isOpen && (
                          <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
                            {emailState.isDrafting && !activeDraft ? (
                              <div className="space-y-2 animate-pulse">
                                <div className="h-3 w-2/3 rounded bg-slate-200" />
                                <div className="h-2.5 w-full rounded bg-slate-200/80" />
                                <div className="h-2.5 w-11/12 rounded bg-slate-200/70" />
                                <div className="h-2.5 w-4/5 rounded bg-slate-200/60" />
                              </div>
                            ) : emailState.error ? (
                              <p
                                role="alert"
                                className="text-xs font-medium text-red-700"
                              >
                                {emailState.error}
                              </p>
                            ) : activeDraft ? (
                              <div className="space-y-2.5">
                                <div className="flex items-start justify-between gap-2 border-b border-slate-200/80 pb-2">
                                  <div className="min-w-0">
                                    <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                                      Subject
                                    </span>
                                    <p className="text-xs font-semibold text-slate-900">
                                      {activeDraft.subject}
                                    </p>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleCopyEmail(
                                        flag.id,
                                        emailState.tone,
                                        activeDraft
                                      )
                                    }
                                    className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50"
                                  >
                                    {isCopied ? (
                                      <>
                                        <svg
                                          className="h-3 w-3 text-emerald-600"
                                          viewBox="0 0 24 24"
                                          fill="none"
                                          stroke="currentColor"
                                          strokeWidth="2.5"
                                          strokeLinecap="round"
                                          strokeLinejoin="round"
                                          aria-hidden="true"
                                        >
                                          <polyline points="20 6 9 17 4 12" />
                                        </svg>
                                        <span>Copied</span>
                                      </>
                                    ) : (
                                      <>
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
                                          <rect
                                            width="14"
                                            height="14"
                                            x="8"
                                            y="8"
                                            rx="2"
                                            ry="2"
                                          />
                                          <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
                                        </svg>
                                        <span>Copy Email</span>
                                      </>
                                    )}
                                  </button>
                                </div>
                                <pre className="whitespace-pre-wrap break-words font-sans text-xs leading-relaxed text-slate-700">
                                  {activeDraft.body}
                                </pre>
                              </div>
                            ) : (
                              <p className="text-xs text-slate-500">
                                No {emailState.tone} draft yet — click{" "}
                                <span className="font-medium text-slate-700">
                                  Draft Negotiation Email
                                </span>{" "}
                                to generate one.
                              </p>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}

          {result.missingClauses && result.missingClauses.length > 0 && (
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
              <div className="flex items-center gap-2">
                <svg
                  className="h-4 w-4 shrink-0 text-slate-500"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <circle cx="12" cy="12" r="10" />
                  <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
                  <path d="M12 17h.01" />
                </svg>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-700">
                  Worth Clarifying (Not Mentioned)
                </h3>
              </div>
              <ul className="mt-2.5 space-y-1.5 pl-1 text-xs leading-relaxed text-slate-600">
                {result.missingClauses.map((item, index) => (
                  <li key={`missing-${index}`} className="flex items-start gap-2">
                    <span
                      aria-hidden="true"
                      className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-slate-400"
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      ) : null}

      <div className="border-t border-slate-100 bg-slate-50/60 px-6 py-3">
        <p className="text-center text-[11px] text-slate-400">
          Redline highlights potential issues for review and does not constitute
          legal advice.
        </p>
      </div>
    </div>
  );
}
