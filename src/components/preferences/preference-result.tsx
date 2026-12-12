"use client";

import { useCallback, useEffect, useState } from "react";
import { api, ApiError } from "@/lib/api-client";
import { dimensions } from "@/lib/preferences/questions";
import { levelLabels } from "@/lib/preferences/scoring";
import { Badge } from "@/components/ui/badge";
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
        {[...result.dimensions]
          .sort((a, b) => b.average - a.average)
          .map((d) => {
            const dim = dimensions[d.key];
            const position = ((d.average - 1) / 4) * 100;
            const tone = d.level === "strong" ? "sage" : d.level === "moderate" ? "gold" : "neutral";
            return (
              <Card key={d.key} className="flex flex-col p-6" data-dimension={d.key}>
                <div className="flex items-start justify-between gap-3">
                  <Eyebrow className="text-muted">{d.label}</Eyebrow>
                  <Badge tone={tone}>{levelLabels[d.level]}</Badge>
                </div>
                <p className="mt-3 text-sm leading-relaxed text-espresso-700">{dim.measures}</p>
                <div className="mt-5">
                  <div className="relative h-1.5 rounded-full bg-beige" aria-hidden>
                    <span className="absolute inset-y-0 left-0 rounded-full bg-terracotta/70" style={{ width: `${position}%` }} />
                  </div>
                  <p className="mt-2 flex justify-between text-xs font-medium text-muted">
                    <span>Average {d.average.toFixed(1)} out of 5</span>
                    <span>
                      {d.questions} question{d.questions === 1 ? "" : "s"}
                    </span>
                  </p>
                </div>
                {d.level === "strong" || d.level === "moderate" ? (
                  <p className="mt-4 text-sm text-espresso-700">
                    <span className="font-semibold text-espresso">People with this preference often enjoy: </span>
                    {dim.mayEnjoy.join(", ")}.
                  </p>
                ) : null}
              </Card>
            );
          })}
      </div>
      <p className="mt-6 text-xs leading-relaxed text-muted">
        Scores are the average of your answers for each area, from 1 (strongly disagree) to 5 (strongly agree): 4.1 to
        5.0 is a strong preference, 3.1 to 4.0 moderate, 2.1 to 3.0 neutral or mixed and 1.0 to 2.0 low. You can
        have several strong preferences at once. A preference shows what you may enjoy, not a skill you have.
      </p>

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
