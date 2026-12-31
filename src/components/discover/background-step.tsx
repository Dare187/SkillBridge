"use client";

import { educationLevels, type EducationLevel } from "@/lib/about/schema";
import type { Experience } from "@/lib/experience/schema";
import { Field, Input } from "@/components/ui/field";
import { InterestsPicker } from "@/components/experience/interests-picker";
import { ChoiceChips } from "./choice-chips";

export type Background = { educationLevel: EducationLevel | null; fieldOfStudy: string; qualification: string };

/** Onboarding screen 2: education (all optional) and career interests. */
export function BackgroundStep({
  value,
  onChange,
  interests,
  onInterestsChange,
}: {
  value: Background;
  onChange: (v: Background) => void;
  interests: Experience["careerInterests"];
  onInterestsChange: (v: Experience["careerInterests"]) => void;
}) {
  return (
    <div className="space-y-14">
      <section aria-labelledby="education-title">
        <h2 id="education-title" className="text-4xl sm:text-5xl">
          Education and interests
        </h2>
        <p className="mt-4 max-w-2xl leading-relaxed text-muted">
          Skip anything that doesn&rsquo;t apply. Your skills matter more to us than your certificates, and no degree
          never counts against you.
        </p>
        <div className="mt-8 grid max-w-2xl gap-8">
          <div>
            <p className="text-sm font-semibold text-espresso">Highest level of education</p>
            <div className="mt-3">
              <ChoiceChips label="Education level" options={educationLevels} value={value.educationLevel} onChange={(v) => onChange({ ...value, educationLevel: v })} clearable />
            </div>
          </div>
          <div className="grid gap-6 sm:grid-cols-2">
            <Field label="Field of study" htmlFor="bg-field" hint="Optional · e.g. Microbiology">
              <Input id="bg-field" value={value.fieldOfStudy} maxLength={80} onChange={(e) => onChange({ ...value, fieldOfStudy: e.target.value })} />
            </Field>
            <Field label="Course or qualification" htmlFor="bg-qual" hint="Optional · e.g. Google Data Analytics certificate">
              <Input id="bg-qual" value={value.qualification} maxLength={120} onChange={(e) => onChange({ ...value, qualification: e.target.value })} />
            </Field>
          </div>
        </div>
      </section>
      <InterestsPicker value={interests} onChange={onInterestsChange} />
    </div>
  );
}
