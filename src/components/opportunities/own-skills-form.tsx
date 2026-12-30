"use client";
import { useState, type FormEvent } from "react";
import { api, ApiError } from "@/lib/api-client";
import { ageBands } from "@/lib/about/schema";
import { cn } from "@/lib/cn";
import { ownSkills } from "@/lib/opportunities/own-skills";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, Select } from "@/components/ui/field";

/** "I already have skills": pick them and go straight to matching opportunities. */
export function OwnSkillsForm<T>({ initial, ageBand, onSaved, onCancel }: { initial: string[]; ageBand: string | null; onSaved: (res: T) => void; onCancel?: () => void }) {
  const [skills, setSkills] = useState(initial);
  const [age, setAge] = useState(ageBand ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!skills.length) return setError("Pick at least one skill.");
    if (!age) return setError("Pick your age range.");
    setBusy(true);
    setError(null);
    try {
      onSaved(await api<T>("/api/opportunities/skills", { method: "PUT", body: { skills, ageBand: age } }));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "That didn't save. Please try again.");
      setBusy(false);
    }
  }

  return (
    <Card className="mb-8 max-w-3xl">
      <form onSubmit={submit} className="space-y-6" data-testid="own-skills">
        <fieldset>
          <legend className="font-display text-3xl">What can you already do?</legend>
          <div className="mt-4 flex flex-wrap gap-2">
            {ownSkills.map((s) => {
              const on = skills.includes(s);
              return (
                <label key={s} className={cn("inline-flex min-h-11 cursor-pointer items-center rounded-full border px-4 text-sm has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-terracotta", on ? "border-espresso bg-espresso text-ivory" : "border-line-strong bg-paper text-espresso-700 hover:border-taupe")}>
                  <input type="checkbox" className="sr-only" checked={on} onChange={() => setSkills(on ? skills.filter((x) => x !== s) : [...skills, s])} />
                  {s}
                </label>
              );
            })}
          </div>
        </fieldset>
        <div className="max-w-xs">
          <Field label="Your age range" htmlFor="own-age" hint="So we only show what's open to you.">
            <Select id="own-age" value={age} onChange={(e) => setAge(e.target.value)}>
              <option value="">Choose</option>
              {ageBands.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.label}
                </option>
              ))}
            </Select>
          </Field>
        </div>
        {error ? <p role="alert" className="text-sm font-medium text-danger">{error}</p> : null}
        <div className="flex flex-wrap gap-3">
          <Button type="submit" loading={busy}>
            See opportunities
          </Button>
          {onCancel ? (
            <Button type="button" variant="secondary" onClick={onCancel}>
              Cancel
            </Button>
          ) : null}
        </div>
      </form>
    </Card>
  );
}
