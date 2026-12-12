"use client";

import { useCallback, useEffect, useState } from "react";
import { api, ApiError } from "@/lib/api-client";
import { dimensions } from "@/lib/preferences/questions";
import type { ProfileView } from "@/lib/server/profile-view";
import { Badge } from "@/components/ui/badge";
import { Button, ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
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

      <Card className="mt-6">
        <p className="text-sm font-semibold uppercase tracking-wide text-brand-700">Preferred setting</p>
        <p className="mt-1 text-lg font-semibold text-navy-900">{result.setting.label}</p>
      </Card>

      <div className="mt-4 space-y-4">
        {result.dimensions.map((d) => {
          const dim = dimensions[d.key];
          const position = ((d.score + 1) / 2) * 100;
          return (
            <Card key={d.key}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-semibold text-navy-900">{d.label}</h2>
                <Badge tone={d.strength === "balanced" ? "neutral" : "brand"}>{d.summary}</Badge>
              </div>
              <div className="mt-4">
                <div className="relative h-2 rounded-full bg-navy-100" aria-hidden>
                  <span
                    className="absolute top-1/2 size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-brand-600 shadow"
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

      <div className="mt-8 flex flex-wrap gap-3">
        <ButtonLink href="/preferences" variant="secondary">
          Change my answers
        </ButtonLink>
        <ButtonLink href="/experience" variant="secondary">
          Edit my experience
        </ButtonLink>
      </div>
      <Notice className="mt-6">
        Next up: SkillBridge will analyse your story to find your skills, with evidence for each one. That step is being
        built now.
      </Notice>
    </div>
  );
}
