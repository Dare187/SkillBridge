"use client";

import { Check } from "lucide-react";
import { ageBands, type AgeBand } from "@/lib/about/schema";
import { cn } from "@/lib/cn";

export function AgePicker({ value, onChange }: { value: AgeBand | null; onChange: (v: AgeBand) => void }) {
  return (
    <section aria-labelledby="age-title">
      <h2 id="age-title" className="text-3xl sm:text-4xl">
        A little about you
      </h2>
      <p className="mt-3 leading-relaxed text-muted">
        How old are you? We use this to suggest paths that fit where you are now, like school, a first job or a change
        of direction.
      </p>
      <div role="radiogroup" aria-labelledby="age-title" className="mt-6 flex flex-wrap gap-2">
        {ageBands.map((band) => {
          const on = value === band.id;
          return (
            <button
              key={band.id}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => onChange(band.id)}
              className={cn(
                "inline-flex min-h-11 items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-terracotta-100",
                on ? "border-terracotta bg-terracotta-50 text-terracotta-700" : "border-line bg-paper text-espresso-700 hover:border-line-strong hover:bg-sand",
              )}
            >
              {on ? <Check className="size-3.5" strokeWidth={2.5} aria-hidden /> : null}
              {band.label}
            </button>
          );
        })}
      </div>
    </section>
  );
}
