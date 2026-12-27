"use client";

import { DOCUMENT_TYPES, type DocumentTypeId } from "@/lib/types";

interface DocumentTypeSelectorProps {
  value: DocumentTypeId;
  onChange: (value: DocumentTypeId) => void;
}

export function DocumentTypeSelector({
  value,
  onChange,
}: DocumentTypeSelectorProps) {
  return (
    <fieldset className="space-y-2.5">
      <div className="flex items-center justify-between">
        <legend className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          1. Document Type
        </legend>
        <span className="text-[11px] text-slate-400">Select one</span>
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {DOCUMENT_TYPES.map((option) => {
          const isSelected = option.id === value;

          return (
            <button
              key={option.id}
              type="button"
              onClick={() => onChange(option.id)}
              aria-pressed={isSelected}
              className={`group relative flex flex-col items-start rounded-xl border px-3.5 py-3 text-left transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500/40 focus-visible:ring-offset-1 ${
                isSelected
                  ? "border-red-500 bg-red-50/50 shadow-[0_0_0_1px_rgba(239,68,68,0.18)]"
                  : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/70"
              }`}
            >
              <div className="flex w-full items-center justify-between gap-2">
                <span
                  className={`text-sm font-medium ${
                    isSelected ? "text-slate-900" : "text-slate-800"
                  }`}
                >
                  {option.label}
                </span>
                <span
                  aria-hidden="true"
                  className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border transition-colors ${
                    isSelected
                      ? "border-red-600 bg-red-600"
                      : "border-slate-300 bg-white group-hover:border-slate-400"
                  }`}
                >
                  {isSelected && (
                    <span className="h-1.5 w-1.5 rounded-full bg-white" />
                  )}
                </span>
              </div>
              <span className="mt-1 text-xs leading-snug text-slate-500">
                {option.description}
              </span>
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}
