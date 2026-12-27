"use client";

interface PasteTextAreaProps {
  value: string;
  onChange: (value: string) => void;
  sourceLabel?: string | null;
  onViewHighlights?: () => void;
}

export function PasteTextArea({
  value,
  onChange,
  sourceLabel,
  onViewHighlights,
}: PasteTextAreaProps) {
  const trimmed = value.trim();
  const wordCount = trimmed ? trimmed.split(/\s+/).length : 0;

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <label
            htmlFor="contract-text"
            className="text-xs font-semibold uppercase tracking-wider text-slate-500"
          >
            3. Paste Contract Text
          </label>
          {sourceLabel && (
            <span className="shrink-0 whitespace-nowrap rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-medium text-slate-500">
              {sourceLabel}
            </span>
          )}
        </div>
        <div className="flex items-center gap-3">
          {onViewHighlights && (
            <button
              type="button"
              onClick={onViewHighlights}
              className="whitespace-nowrap text-[11px] font-medium text-red-600 transition-colors hover:text-red-700"
            >
              View highlights
            </button>
          )}
          <span className="whitespace-nowrap font-mono text-[11px] text-slate-400">
            {wordCount.toLocaleString()} {wordCount === 1 ? "word" : "words"}
          </span>
          {value.length > 0 && (
            <button
              type="button"
              onClick={() => onChange("")}
              className="text-[11px] font-medium text-slate-500 transition-colors hover:text-red-600"
            >
              Clear
            </button>
          )}
        </div>
      </div>

      <textarea
        id="contract-text"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder="Paste specific clauses or the full agreement text here..."
        rows={7}
        className="w-full resize-y rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm leading-relaxed text-slate-800 placeholder:text-slate-400 transition-colors focus:border-red-400 focus:outline-none focus:ring-2 focus:ring-red-500/15"
      />
    </div>
  );
}
