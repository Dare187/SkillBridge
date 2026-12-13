"use client";

import { Check } from "lucide-react";
import { cn } from "@/lib/cn";

/** A row of single-choice chips with radio semantics. Clicking the chosen one again clears it when `clearable`. */
export function ChoiceChips<T extends string>({
  label,
  options,
  value,
  onChange,
  clearable = false,
}: {
  label: string;
  options: ReadonlyArray<{ id: T; label: string }>;
  value: T | null;
  onChange: (v: T | null) => void;
  clearable?: boolean;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((o) => {
        const on = value === o.id;
        return (
          <button
            key={o.id}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onChange(on && clearable ? null : o.id)}
            className={cn(
              "inline-flex min-h-11 items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-terracotta-100",
              on ? "border-terracotta bg-terracotta-50 text-terracotta-700" : "border-line bg-paper text-espresso-700 hover:border-line-strong hover:bg-sand",
            )}
          >
            {on ? <Check className="size-3.5" strokeWidth={2.5} aria-hidden /> : null}
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
