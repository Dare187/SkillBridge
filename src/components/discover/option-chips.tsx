"use client";

import { Check } from "lucide-react";
import type { FollowUp } from "@/lib/activities/catalog";
import { cn } from "@/lib/cn";

/** A follow-up question answered with tappable chips: checkboxes for "multi", radios for "single". */
export function OptionChips({ question, value, onChange }: { question: FollowUp; value: string[]; onChange: (next: string[]) => void }) {
  const single = question.kind === "single";
  const labelId = `q-${question.id.replace(/\W/g, "-")}`;

  function toggle(id: string) {
    if (single) onChange(value.includes(id) ? [] : [id]);
    else onChange(value.includes(id) ? value.filter((v) => v !== id) : [...value, id]);
  }

  return (
    <div role={single ? "radiogroup" : "group"} aria-labelledby={labelId} className="space-y-3">
      <p id={labelId} className="font-medium text-espresso">
        {question.prompt}
        <span className="ml-2 text-xs font-normal text-muted">{single ? "Pick one" : "Pick any"}</span>
      </p>
      <div className="flex flex-wrap gap-2">
        {question.options.map((opt) => {
          const on = value.includes(opt.id);
          return (
            <button
              key={opt.id}
              type="button"
              role={single ? "radio" : undefined}
              aria-checked={single ? on : undefined}
              aria-pressed={single ? undefined : on}
              onClick={() => toggle(opt.id)}
              className={cn(
                "inline-flex min-h-11 items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-terracotta-100",
                on
                  ? "border-terracotta bg-terracotta-50 text-terracotta-700"
                  : "border-line bg-paper text-espresso-700 hover:border-line-strong hover:bg-sand",
              )}
            >
              {on ? <Check className="size-3.5" strokeWidth={2.5} aria-hidden /> : null}
              {opt.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
