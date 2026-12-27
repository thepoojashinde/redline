import type { DocumentTypeOption } from "@/lib/types";

interface RiskEmptyStateProps {
  documentType: DocumentTypeOption;
  hasInput: boolean;
}

const SEVERITY_LEGEND = [
  { label: "High", dot: "bg-red-600", text: "text-red-700", bg: "bg-red-50 border-red-200/80" },
  { label: "Medium", dot: "bg-amber-500", text: "text-amber-700", bg: "bg-amber-50 border-amber-200/80" },
  { label: "Low", dot: "bg-slate-400", text: "text-slate-600", bg: "bg-slate-100 border-slate-200" },
] as const;

export function RiskEmptyState({
  documentType,
  hasInput,
}: RiskEmptyStateProps) {
  return (
    <div className="flex h-full min-h-[520px] flex-col rounded-2xl border border-slate-200 bg-white shadow-2xs">
      <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
        <div className="flex items-center gap-2.5">
          <h2 className="text-sm font-semibold text-slate-900">
            Risk Analysis
          </h2>
          <span className="rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-[11px] font-medium text-slate-500">
            0 flags
          </span>
        </div>

        <span className="text-xs font-medium text-slate-500">
          {documentType.label}
        </span>
      </div>

      <div className="relative flex flex-1 flex-col items-center justify-center overflow-hidden px-6 py-12">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-6 top-6 space-y-3 opacity-60"
        >
          <div className="rounded-xl border border-dashed border-slate-200 border-l-2 border-l-red-300 bg-slate-50/40 p-4">
            <div className="flex items-center gap-2">
              <div className="h-2.5 w-12 rounded-full bg-red-100" />
              <div className="h-2.5 w-32 rounded-full bg-slate-200/80" />
            </div>
            <div className="mt-3 h-2 w-4/5 rounded-full bg-slate-100" />
            <div className="mt-2 h-2 w-3/5 rounded-full bg-slate-100" />
          </div>
          <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/30 p-4">
            <div className="flex items-center gap-2">
              <div className="h-2.5 w-14 rounded-full bg-slate-200/70" />
              <div className="h-2.5 w-24 rounded-full bg-slate-200/60" />
            </div>
            <div className="mt-3 h-2 w-2/3 rounded-full bg-slate-100" />
          </div>
          <div className="absolute inset-0 bg-gradient-to-b from-transparent via-white/70 to-white" />
        </div>

        <div className="relative z-10 mt-16 flex max-w-sm flex-col items-center text-center">
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl border border-slate-200 bg-white text-slate-700 shadow-xs">
            <svg
              className="h-5 w-5 text-red-600"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z" />
              <line x1="4" x2="4" y1="22" y2="15" />
            </svg>
          </div>

          <h3 className="text-base font-semibold tracking-tight text-slate-900">
            {hasInput ? "Ready to scan for red flags" : "No clauses flagged yet"}
          </h3>
          <p className="mt-2 text-sm leading-relaxed text-slate-500">
            Upload a PDF or paste text to inspect{" "}
            <span className="font-medium text-slate-700">
              {documentType.focusHint}
            </span>
            . Severity-ranked risk cards will appear here.
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
            {SEVERITY_LEGEND.map((item) => (
              <span
                key={item.label}
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium ${item.bg} ${item.text}`}
              >
                <span
                  aria-hidden="true"
                  className={`h-1.5 w-1.5 rounded-full ${item.dot}`}
                />
                {item.label} risk
              </span>
            ))}
          </div>
        </div>
      </div>

      <div className="border-t border-slate-100 bg-slate-50/60 px-6 py-3">
        <p className="text-center text-[11px] text-slate-400">
          Redline highlights potential issues for review and does not constitute
          legal advice.
        </p>
      </div>
    </div>
  );
}
