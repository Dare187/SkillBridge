"use client";

import { useCallback, useEffect, useState } from "react";
import { api, ApiError } from "@/lib/api-client";
import { dimensions } from "@/lib/preferences/questions";
import type { ProfileView } from "@/lib/server/profile-view";
import { Button, ButtonLink } from "@/components/ui/button";
import { Card, Eyebrow } from "@/components/ui/card";
import { ErrorState, LoadingState, Notice } from "@/components/ui/status";

export function PreferenceResultView() {
  const [profile, setProfile] = useState<ProfileView | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      setProfile(await api<ProfileView>("/api/profile"));
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "We couldn't load your results.");
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial data load
    void load();
  }, [load]);

  if (error) return <ErrorState message={error} action={<Button onClick={load}>Try again</Button>} />;
  if (!profile) return <LoadingState message="Loading your results…" />;

  const result = profile.preferences?.result;
  if (!result) {
    return (
      <Notice>
        <p>You haven&rsquo;t answered the work-preference questions yet.</p>
        <ButtonLink href="/preferences" className="mt-4">
          Answer the questions
        </ButtonLink>
      </Notice>
    );
  }

  return (
    <div className="max-w-3xl">
      <Notice>
        These reflect what you told us about how you like to work today. They help us order career suggestions; they
        never decide what you&rsquo;re capable of. This is not a clinical or scientifically validated assessment.
      </Notice>

      <div className="mt-8 rounded-[var(--radius-card)] bg-espresso p-7 text-ivory sm:p-8">
        <p className="label-caps text-terracotta">Preferred setting</p>
        <p className="mt-3 font-display text-3xl leading-snug sm:text-4xl">{result.setting.label}</p>
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        {result.dimensions.map((d) => {
          const dim = dimensions[d.key];
          const position = ((d.score + 1) / 2) * 100;
          return (
            <Card key={d.key} className="flex flex-col p-6 sm:last:col-span-2">
              <Eyebrow className="text-muted">{d.label}</Eyebrow>
              <p className="mt-2 text-lg font-medium text-espresso">{d.summary}</p>
              <div className="mt-auto pt-6">
                <div className="relative h-1.5 rounded-full bg-beige" aria-hidden>
                  <span className="absolute left-1/2 top-1/2 h-3 w-px -translate-y-1/2 bg-line-strong" />
                  <span
                    className="absolute top-1/2 size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-paper bg-terracotta shadow-[var(--shadow-soft)]"
                    style={{ left: `${position}%` }}
                  />
                </div>
                <div className="mt-2 flex justify-between text-xs font-medium text-muted">
                  <span>{dim.low}</span>
                  <span>{dim.high}</span>
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      <div className="mt-10 flex flex-wrap gap-3">
        <ButtonLink href="/preferences" variant="secondary">
          Change my answers
        </ButtonLink>
        <ButtonLink href="/experience" variant="secondary">
          Edit my experience
        </ButtonLink>
      </div>
      <div className="mt-10 flex flex-col items-start gap-4 rounded-[var(--radius-card)] bg-terracotta-deep p-8 text-paper sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="label-caps text-terracotta-100">Next step</p>
          <p className="mt-2 font-display text-3xl">Find the skills in your story.</p>
        </div>
        <ButtonLink href="/skills" variant="inverse">
          See my skills
        </ButtonLink>
      </div>
    </div>
  );
}
