"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api, ApiError } from "@/lib/api-client";
import { careerInterestAreas, experienceSections, type ExperienceSectionKey } from "@/lib/experience/sections";
import {
  LIMITS,
  type Experience,
  type ExperienceEntry,
  type ReadinessProblem,
  experienceReadiness,
} from "@/lib/experience/schema";
import type { ProfileView } from "@/lib/server/profile-view";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, Input, Textarea } from "@/components/ui/field";
import { ErrorState, LoadingState, Notice } from "@/components/ui/status";
import { cn } from "@/lib/cn";

type Step = { kind: "section"; key: ExperienceSectionKey } | { kind: "interests" } | { kind: "review" };

const steps: Step[] = [
  ...experienceSections.map((s) => ({ kind: "section" as const, key: s.key })),
  { kind: "interests" },
  { kind: "review" },
];

function stepTitle(step: Step) {
  if (step.kind === "section") return experienceSections.find((s) => s.key === step.key)!.title;
  return step.kind === "interests" ? "Career interests" : "Review";
}

function newEntry(): ExperienceEntry {
  return { id: crypto.randomUUID(), title: "", organisation: "", period: "", description: "" };
}

const isBlank = (e: ExperienceEntry) => !e.title.trim() && !e.description.trim() && !e.organisation.trim() && !e.period.trim();

/** Drop untouched entries so empty "Add entry" clicks don't block saving. */
function compact(experience: Experience): Experience {
  const next = { ...experience };
  for (const s of experienceSections) next[s.key] = experience[s.key].filter((e) => !isBlank(e));
  return next;
}

/** Map server validation issues (e.g. "formalWork.0.title") to entry ids for inline errors. */
function issuesToFieldErrors(experience: Experience, issues: ApiError["issues"]) {
  const errors: Record<string, string> = {};
  for (const issue of issues) {
    const [section, index, field] = issue.path.split(".");
    const entry = experience[section as ExperienceSectionKey]?.[Number(index)];
    if (entry && field) errors[`${entry.id}.${field}`] = issue.message;
  }
  return errors;
}

export function ExperienceWizard() {
  const router = useRouter();
  const [experience, setExperience] = useState<Experience | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [stepIndex, setStepIndex] = useState(0);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const load = useCallback(async () => {
    setLoadError(null);
    try {
      const profile = await api<ProfileView>("/api/profile");
      setExperience(profile.experience);
    } catch (e) {
      setLoadError(e instanceof ApiError ? e.message : "We couldn't load your answers.");
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial data load
    void load();
  }, [load]);

  if (loadError) {
    return <ErrorState title="We couldn't load your answers" message={loadError} action={<Button onClick={load}>Try again</Button>} />;
  }
  if (!experience) return <LoadingState message="Loading your answers…" />;

  const step = steps[stepIndex];
  const readiness = experienceReadiness(compact(experience));

  async function save(next: number): Promise<boolean> {
    const payload = compact(experience!);
    // Entries with text but no title can't be saved: flag them inline before calling the server.
    const missing: Record<string, string> = {};
    for (const s of experienceSections) {
      for (const e of payload[s.key]) if (e.title.trim().length < 2) missing[`${e.id}.title`] = "Add a short title";
    }
    if (Object.keys(missing).length) {
      setFieldErrors(missing);
      setSaveError("Some entries need a title before we can save them.");
      return false;
    }

    setSaving(true);
    setSaveError(null);
    setFieldErrors({});
    try {
      const res = await api<{ experience: Experience }>("/api/profile/experience", { method: "PUT", body: payload });
      setExperience(res.experience);
      setStepIndex(next);
      window.scrollTo({ top: 0, behavior: "smooth" });
      return true;
    } catch (e) {
      if (e instanceof ApiError) {
        setFieldErrors(issuesToFieldErrors(payload, e.issues));
        setSaveError(e.message);
      } else {
        setSaveError("We couldn't save your answers. Please try again.");
      }
      return false;
    } finally {
      setSaving(false);
    }
  }

  function updateEntries(key: ExperienceSectionKey, entries: ExperienceEntry[]) {
    setExperience((prev) => (prev ? { ...prev, [key]: entries } : prev));
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[220px_1fr]">
      <nav aria-label="Experience sections" className="hidden lg:block">
        <ol className="space-y-1 text-sm">
          {steps.map((s, i) => (
            <li key={i}>
              <button
                type="button"
                onClick={() => !saving && save(i)}
                className={cn(
                  "w-full rounded-lg px-3 py-2 text-left",
                  i === stepIndex ? "bg-brand-50 font-semibold text-brand-700" : "text-muted hover:bg-navy-50",
                )}
                aria-current={i === stepIndex ? "step" : undefined}
              >
                {stepTitle(s)}
                {s.kind === "section" && experience[s.key].length > 0 ? (
                  <span className="ml-1 text-xs text-muted">({experience[s.key].length})</span>
                ) : null}
              </button>
            </li>
          ))}
        </ol>
      </nav>

      <div>
        <p className="text-sm text-muted lg:hidden">
          Part {stepIndex + 1} of {steps.length}
        </p>

        {step.kind === "section" ? (
          <SectionStep
            sectionKey={step.key}
            entries={experience[step.key]}
            onChange={(entries) => updateEntries(step.key, entries)}
            errors={fieldErrors}
          />
        ) : step.kind === "interests" ? (
          <InterestsStep
            value={experience.careerInterests}
            onChange={(careerInterests) => setExperience({ ...experience, careerInterests })}
          />
        ) : (
          <ReviewStep experience={experience} problems={readiness.problems} onEdit={(i) => setStepIndex(i)} />
        )}

        {saveError ? (
          <p role="alert" className="mt-6 rounded-xl bg-danger-50 px-4 py-3 text-sm text-danger-600">
            {saveError}
          </p>
        ) : null}

        <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-6">
          <Button variant="secondary" onClick={() => save(stepIndex - 1)} disabled={stepIndex === 0 || saving}>
            Back
          </Button>
          {step.kind === "review" ? (
            <Button
              onClick={async () => {
                if ((await save(stepIndex)) && readiness.ready) router.push("/preferences");
              }}
              disabled={!readiness.ready || saving}
            >
              {saving ? "Saving…" : "Continue to work preferences"}
            </Button>
          ) : (
            <Button onClick={() => save(stepIndex + 1)} disabled={saving}>
              {saving ? "Saving…" : "Save and continue"}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

function SectionStep({
  sectionKey,
  entries,
  onChange,
  errors,
}: {
  sectionKey: ExperienceSectionKey;
  entries: ExperienceEntry[];
  onChange: (entries: ExperienceEntry[]) => void;
  errors: Record<string, string>;
}) {
  const section = experienceSections.find((s) => s.key === sectionKey)!;
  const update = (id: string, patch: Partial<ExperienceEntry>) => onChange(entries.map((e) => (e.id === id ? { ...e, ...patch } : e)));

  return (
    <section aria-labelledby="section-title">
      <h2 id="section-title" className="text-2xl font-bold text-navy-900">
        {section.title}
      </h2>
      <p className="mt-2 text-muted">{section.intro}</p>
      <p className="mt-1 text-sm text-muted">Nothing to add here? That&rsquo;s fine, just continue.</p>

      <div className="mt-6 space-y-5">
        {entries.map((entry, i) => {
          const fid = (f: string) => `${entry.id}-${f}`;
          return (
            <Card key={entry.id} className="space-y-4">
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold text-navy-800">
                  {section.title} {i + 1}
                </p>
                <button
                  type="button"
                  className="text-sm font-medium text-danger-600 hover:underline"
                  onClick={() => onChange(entries.filter((e) => e.id !== entry.id))}
                >
                  Remove
                </button>
              </div>
              <Field label={section.labels.title} htmlFor={fid("title")} error={errors[`${entry.id}.title`]}>
                <Input
                  id={fid("title")}
                  value={entry.title}
                  maxLength={LIMITS.title}
                  placeholder={section.placeholders.title}
                  aria-invalid={!!errors[`${entry.id}.title`]}
                  onChange={(e) => update(entry.id, { title: e.target.value })}
                />
              </Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label={section.labels.organisation} htmlFor={fid("org")} error={errors[`${entry.id}.organisation`]}>
                  <Input
                    id={fid("org")}
                    value={entry.organisation}
                    maxLength={LIMITS.organisation}
                    placeholder={section.placeholders.organisation}
                    onChange={(e) => update(entry.id, { organisation: e.target.value })}
                  />
                </Field>
                <Field label={section.labels.period} htmlFor={fid("period")} error={errors[`${entry.id}.period`]}>
                  <Input
                    id={fid("period")}
                    value={entry.period}
                    maxLength={LIMITS.period}
                    placeholder={section.placeholders.period}
                    onChange={(e) => update(entry.id, { period: e.target.value })}
                  />
                </Field>
              </div>
              <Field
                label="What did you do?"
                htmlFor={fid("desc")}
                error={errors[`${entry.id}.description`]}
                hint={`${entry.description.length}/${LIMITS.description}. Specific details help us find your skills.`}
              >
                <Textarea
                  id={fid("desc")}
                  value={entry.description}
                  maxLength={LIMITS.description}
                  placeholder={section.placeholders.description}
                  onChange={(e) => update(entry.id, { description: e.target.value })}
                />
              </Field>
            </Card>
          );
        })}
      </div>

      {entries.length < LIMITS.entriesPerSection ? (
        <Button variant="secondary" className="mt-5" onClick={() => onChange([...entries, newEntry()])}>
          + Add {entries.length ? "another" : "an"} entry
        </Button>
      ) : null}
    </section>
  );
}

function InterestsStep({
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
      <h2 id="interests-title" className="text-2xl font-bold text-navy-900">
        Career interests
      </h2>
      <p className="mt-2 text-muted">Which areas are you curious about? Pick as many as you like.</p>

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
                  "rounded-full border px-4 py-2 text-sm font-medium transition-colors",
                  on ? "border-brand-600 bg-brand-600 text-white" : "border-line bg-white text-navy-800 hover:border-brand-500",
                )}
              >
                {area}
              </button>
            );
          })}
        </div>
      </fieldset>

      <div className="mt-6">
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

function ReviewStep({
  experience,
  problems,
  onEdit,
}: {
  experience: Experience;
  problems: ReadinessProblem[];
  onEdit: (stepIndex: number) => void;
}) {
  const stepFor = (section: ReadinessProblem["section"]) =>
    section === "careerInterests" ? steps.findIndex((s) => s.kind === "interests") : section === "overall" ? 0 : steps.findIndex((s) => s.kind === "section" && s.key === section);

  return (
    <section aria-labelledby="review-title">
      <h2 id="review-title" className="text-2xl font-bold text-navy-900">
        Review your story
      </h2>
      <p className="mt-2 text-muted">We&rsquo;ll only use what you&rsquo;ve written here to find your skills.</p>

      {problems.length ? (
        <div className="mt-6 rounded-card border border-warning-600/20 bg-warning-50 p-5 text-sm text-warning-600">
          <p className="font-semibold">A few things to finish first</p>
          <ul className="mt-2 space-y-1">
            {problems.map((p, i) => (
              <li key={i}>
                {p.message}{" "}
                <button type="button" className="font-semibold underline" onClick={() => onEdit(stepFor(p.section))}>
                  Fix
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <Notice className="mt-6">Looking good. Next, a short check on how you like to work.</Notice>
      )}

      <div className="mt-6 space-y-4">
        {experienceSections.map((s, i) => (
          <Card key={s.key} className="p-5">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-navy-900">{s.title}</h3>
              <button type="button" className="text-sm font-medium text-brand-700 hover:underline" onClick={() => onEdit(i)}>
                Edit
              </button>
            </div>
            {experience[s.key].length ? (
              <ul className="mt-2 space-y-1 text-sm text-muted">
                {experience[s.key].map((e) => (
                  <li key={e.id}>
                    <span className="font-medium text-navy-800">{e.title}</span>
                    {e.organisation ? `, ${e.organisation}` : ""}
                    {e.period ? ` (${e.period})` : ""}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-sm text-muted">Nothing added.</p>
            )}
          </Card>
        ))}
        <Card className="p-5">
          <h3 className="font-semibold text-navy-900">Career interests</h3>
          <p className="mt-2 text-sm text-muted">
            {experience.careerInterests.areas.length ? experience.careerInterests.areas.join(", ") : "No areas picked."}
          </p>
          {experience.careerInterests.notes ? <p className="mt-1 text-sm text-muted">{experience.careerInterests.notes}</p> : null}
        </Card>
      </div>
    </section>
  );
}
