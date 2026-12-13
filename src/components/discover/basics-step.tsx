"use client";

import { ageBands, situations, type AgeBand, type Situation } from "@/lib/about/schema";
import { Field, Input } from "@/components/ui/field";
import { ChoiceChips } from "./choice-chips";

export type Basics = { name: string; ageBand: AgeBand | null; location: string; situation: Situation | null };

/** Onboarding screen 1: only the essentials. */
export function BasicsStep({ value, onChange }: { value: Basics; onChange: (v: Basics) => void }) {
  return (
    <section aria-labelledby="basics-title">
      <h2 id="basics-title" className="text-4xl sm:text-5xl">
        First, a little about you
      </h2>
      <p className="mt-4 max-w-2xl leading-relaxed text-muted">Four quick things. Only your age range is needed; the rest helps us tailor suggestions.</p>
      <div className="mt-8 grid max-w-2xl gap-8">
        <Field label="What should we call you?" htmlFor="basics-name" hint="Optional · a first name is enough">
          <Input id="basics-name" value={value.name} maxLength={60} autoComplete="given-name" onChange={(e) => onChange({ ...value, name: e.target.value })} />
        </Field>
        <div>
          <p id="age-label" className="text-sm font-semibold text-espresso">
            Age range
          </p>
          <p className="mt-1 text-sm text-muted">So suggestions fit where you are now: school, a first job or a change of direction.</p>
          <div className="mt-3">
            <ChoiceChips label="Age range" options={ageBands} value={value.ageBand} onChange={(v) => v && onChange({ ...value, ageBand: v })} />
          </div>
        </div>
        <Field label="Where are you based?" htmlFor="basics-location" hint="Optional · a city or state, e.g. Lagos">
          <Input id="basics-location" value={value.location} maxLength={80} autoComplete="address-level2" onChange={(e) => onChange({ ...value, location: e.target.value })} />
        </Field>
        <div>
          <p className="text-sm font-semibold text-espresso">What best describes you right now?</p>
          <div className="mt-3">
            <ChoiceChips label="Current situation" options={situations} value={value.situation} onChange={(v) => onChange({ ...value, situation: v })} clearable />
          </div>
        </div>
      </div>
    </section>
  );
}
