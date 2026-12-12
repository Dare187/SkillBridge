"use client";

import { careerInterestAreas } from "@/lib/experience/sections";
import { LIMITS, type Experience } from "@/lib/experience/schema";
import { Field, Textarea } from "@/components/ui/field";
import { cn } from "@/lib/cn";

/** Career interest chips plus an optional note. Shared by the discovery flow. */
export function InterestsPicker({
  value,
  onChange,
}: {
  value: Experience["careerInterests"];
  onChange: (v: Experience["careerInterests"]) => void;
}) {
  const toggle = (area: (typeof careerInterestAreas)[number]) =>
    onChange({
      ...value,
      areas: value.areas.includes(area) ? value.areas.filter((a) => a !== area) : [...value.areas, area],
    });

  return (
    <section aria-labelledby="interests-title">
      <h2 id="interests-title" className="text-3xl">
        Where would you like to grow?
      </h2>
      <p className="mt-3 leading-relaxed text-muted">Which areas are you curious about? Pick as many as you like.</p>

      <fieldset className="mt-6">
        <legend className="sr-only">Career areas</legend>
        <div className="flex flex-wrap gap-2">
          {careerInterestAreas.map((area) => {
            const on = value.areas.includes(area);
            return (
              <button
                key={area}
                type="button"
                aria-pressed={on}
                onClick={() => toggle(area)}
                className={cn(
                  "inline-flex items-center gap-2 rounded-full border px-4 py-2.5 text-sm font-medium transition-colors",
                  on
                    ? "border-terracotta bg-terracotta-50 text-terracotta-700"
                    : "border-line bg-paper text-espresso-700 hover:border-line-strong hover:bg-sand",
                )}
              >
                {on ? (
                  <svg viewBox="0 0 16 16" className="size-3.5" aria-hidden>
                    <path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                ) : null}
                {area}
              </button>
            );
          })}
        </div>
      </fieldset>

      <div className="mt-8">
        <Field label="Anything else about the work you'd like to do?" htmlFor="interest-notes" hint="Optional: goals, roles you've heard of, things you definitely don't want.">
          <Textarea
            id="interest-notes"
            value={value.notes}
            maxLength={LIMITS.interests}
            placeholder="e.g. I'd love to work with data but I don't want to code all day…"
            onChange={(e) => onChange({ ...value, notes: e.target.value })}
          />
        </Field>
      </div>
    </section>
  );
}

