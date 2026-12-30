"use client";
import { useState, type FormEvent } from "react";
import { api, ApiError } from "@/lib/api-client";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/field";

/** "Can't find your skill?" Sends the name to the site's owner. */
export function RequestSkill({ initial = "" }: { initial?: string }) {
  const [skill, setSkill] = useState(initial);
  const [sent, setSent] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | undefined>();

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(undefined);
    try {
      setSent((await api<{ skill: string }>("/api/learn/request", { method: "POST", body: { skill } })).skill);
      setSkill("");
    } catch (err) {
      setError(err instanceof ApiError ? (err.issues[0]?.message ?? err.message) : "That didn't send. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card tone="sand" className="mt-10 max-w-2xl">
      <form onSubmit={submit} noValidate data-testid="request-skill">
        <h2 className="font-display text-3xl">Can&rsquo;t find your skill?</h2>
        <p className="mt-1 text-sm text-espresso-700">Tell us, and we&rsquo;ll use it to decide what to add next.</p>
        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="flex-1">
            <Field label="Skill you want to learn" htmlFor="request-skill" error={error}>
              <Input id="request-skill" value={skill} onChange={(e) => setSkill(e.target.value)} maxLength={60} placeholder="For example, photography" aria-invalid={!!error || undefined} />
            </Field>
          </div>
          <Button type="submit" loading={busy}>
            Request this skill
          </Button>
        </div>
        <p role="status" className="mt-3 text-sm font-medium text-sage-700">
          {sent ? `Thank you. We've saved your request for ${sent}.` : ""}
        </p>
      </form>
    </Card>
  );
}
