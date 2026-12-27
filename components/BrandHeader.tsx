export function BrandHeader() {
  return (
    <header className="sticky top-0 z-10 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <div
            aria-hidden="true"
            className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 text-white shadow-xs"
          >
            <svg
              className="h-4 w-4"
              viewBox="0 0 24 24"
              fill="none"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M4 7h10" className="stroke-slate-300" />
              <path d="M4 12h16" className="stroke-red-500" />
              <path d="M4 17h7" className="stroke-white" />
            </svg>
          </div>
          <div className="flex items-baseline gap-2.5">
            <span className="text-base font-semibold tracking-tight text-slate-900">
              Red<span className="text-red-600">line</span>
            </span>
            <span className="hidden text-xs text-slate-400 sm:inline">
              Contract &amp; Rent-Agreement Analyzer
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-600">
          <span
            aria-hidden="true"
            className="h-1.5 w-1.5 rounded-full bg-red-500"
          />
          <span>Private review workspace</span>
        </div>
      </div>
    </header>
  );
}
