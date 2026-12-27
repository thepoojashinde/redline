import type { AnalysisResult, RiskSeverity } from "@/lib/schema";
import type { DocumentTypeOption } from "@/lib/types";

interface RiskResultsProps {
  documentType: DocumentTypeOption;
  result: AnalysisResult | null;
  isLoading: boolean;
}

const SEVERITY_STYLES: Record<
  RiskSeverity,
  {
    label: string;
    badge: string;
    dot: string;
    borderLeft: string;
    quoteBorder: string;
    quoteBg: string;
  }
> = {
  high: {
    label: "High risk",
    badge: "border-red-200 bg-red-50 text-red-700",
    dot: "bg-red-600",
    borderLeft: "border-l-red-500",
    quoteBorder: "border-l-red-300",
    quoteBg: "bg-red-50/40",
  },
  medium: {
    label: "Medium risk",
    badge: "border-amber-200 bg-amber-50 text-amber-800",
    dot: "bg-amber-500",
    borderLeft: "border-l-amber-400",
    quoteBorder: "border-l-amber-300",
    quoteBg: "bg-amber-50/40",
  },
  low: {
    label: "Low risk",
    badge: "border-slate-200 bg-slate-100 text-slate-700",
    dot: "bg-slate-400",
    borderLeft: "border-l-slate-300",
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
}: RiskResultsProps) {
  const flagCount = result?.flags.length ?? 0;
  const sortedFlags = result
    ? [...result.flags].sort(
        (a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity]
      )
    : [];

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
              Scanning...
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
                return (
                  <article
                    key={flag.id}
                    className={`rounded-xl border border-slate-200 border-l-4 bg-white p-4 shadow-2xs ${style.borderLeft}`}
                  >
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
                  </article>
                );
              })}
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
