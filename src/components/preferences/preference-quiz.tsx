"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api, ApiError } from "@/lib/api-client";
import { questions, settings, type SettingKey } from "@/lib/preferences/questions";
import type { PreferenceAnswers } from "@/lib/preferences/scoring";
import type { ProfileView } from "@/lib/server/profile-view";
import { Button, ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ErrorState, LoadingState, Notice } from "@/components/ui/status";
import { cn } from "@/lib/cn";

const scale = [
  { value: -2, label: "Very much A" },
  { value: -1, label: "Somewhat A" },
  { value: 0, label: "Both equally" },
  { value: 1, label: "Somewhat B" },
  { value: 2, label: "Very much B" },
];

type Draft = { scale: Record<string, number>; setting: SettingKey | null };

export function PreferenceQuiz() {
  const router = useRouter();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [experienceReady, setExperienceReady] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [index, setIndex] = useState(0);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoadError(null);
    try {
      const profile = await api<ProfileView>("/api/profile");
      setExperienceReady(profile.readiness.ready);
      setDraft(profile.preferences ? { ...profile.preferences.answers } : { scale: {}, setting: null });
    } catch (e) {
      setLoadError(e instanceof ApiError ? e.message : "We couldn't load your answers.");
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial data load
    void load();
  }, [load]);

  if (loadError) {
    return <ErrorState title="We couldn't load the questions" message={loadError} action={<Button onClick={load}>Try again</Button>} />;
  }
  if (!draft) return <LoadingState message="Loading…" />;

  if (!experienceReady) {
    return (
      <Notice>
        <p className="font-semibold">Start with your experience</p>
        <p className="mt-1">We need your story first so your preferences can be matched to real skills.</p>
        <ButtonLink href="/experience" className="mt-4">
          Go to your experience
        </ButtonLink>
      </Notice>
    );
  }

  const q = questions[index];
  const answered = q.kind === "scale" ? draft.scale[q.id] !== undefined : draft.setting !== null;
  const isLast = index === questions.length - 1;

  async function submit() {
    setSaving(true);
    setSaveError(null);
    try {
      await api("/api/profile/preferences", { method: "PUT", body: draft as PreferenceAnswers });
      router.push("/preferences/result");
    } catch (e) {
      setSaveError(e instanceof ApiError ? e.message : "We couldn't save your answers. Please try again.");
      setSaving(false);
    }
  }

  return (
    <div className="max-w-2xl">
      <Notice className="mb-6">
        This is a short reflection on how you like to work, not a personality test or clinical assessment. There are no
        right or wrong answers, and your answers never limit which careers you can pursue.
      </Notice>

      <div className="mb-4 flex items-center justify-between text-sm text-muted">
        <span>
          Question {index + 1} of {questions.length}
        </span>
        <span>{Math.round(((index + (answered ? 1 : 0)) / questions.length) * 100)}% done</span>
      </div>

      <Card className="p-4 sm:p-6">
        <fieldset>
          <legend className="text-xl font-semibold text-navy-900">{q.prompt}</legend>

          {q.kind === "scale" ? (
            <>
              <div className="mt-6 grid gap-3 sm:grid-cols-2">
                <p className="rounded-xl bg-navy-50 p-4 text-sm text-navy-800">
                  <span className="font-bold text-brand-700">A.</span> {q.a}
                </p>
                <p className="rounded-xl bg-navy-50 p-4 text-sm text-navy-800">
                  <span className="font-bold text-brand-700">B.</span> {q.b}
                </p>
              </div>
              <div className="mt-6 grid grid-cols-5 gap-1 sm:gap-2" role="radiogroup" aria-label="Your answer">
                {scale.map((option) => {
                  const on = draft.scale[q.id] === option.value;
                  return (
                    <label
                      key={option.value}
                      className={cn(
                        "flex cursor-pointer flex-col items-center gap-2 rounded-xl border px-1 py-2 text-center text-[11px] font-medium leading-tight transition-colors sm:p-2 sm:text-sm",
                        on ? "border-brand-600 bg-brand-50 text-brand-700" : "border-line text-muted hover:border-brand-500",
                      )}
                    >
                      <input
                        type="radio"
                        name={q.id}
                        value={option.value}
                        checked={on}
                        onChange={() => setDraft({ ...draft, scale: { ...draft.scale, [q.id]: option.value } })}
                        className="accent-brand-600"
                      />
                      {option.label}
                    </label>
                  );
                })}
              </div>
            </>
          ) : (
            <div className="mt-6 grid gap-3" role="radiogroup" aria-label="Your answer">
              {(Object.entries(settings) as [SettingKey, string][]).map(([key, label]) => {
                const on = draft.setting === key;
                return (
                  <label
                    key={key}
                    className={cn(
                      "flex cursor-pointer items-center gap-3 rounded-xl border p-4 transition-colors",
                      on ? "border-brand-600 bg-brand-50 text-brand-700" : "border-line text-navy-800 hover:border-brand-500",
                    )}
                  >
                    <input
                      type="radio"
                      name={q.id}
                      value={key}
                      checked={on}
                      onChange={() => setDraft({ ...draft, setting: key })}
                      className="accent-brand-600"
                    />
                    {label}
                  </label>
                );
              })}
            </div>
          )}
        </fieldset>
      </Card>

      {saveError ? (
        <p role="alert" className="mt-4 rounded-xl bg-danger-50 px-4 py-3 text-sm text-danger-600">
          {saveError}
        </p>
      ) : null}

      <div className="mt-6 flex justify-between">
        <Button variant="secondary" onClick={() => setIndex(index - 1)} disabled={index === 0 || saving}>
          Back
        </Button>
        {isLast ? (
          <Button onClick={submit} disabled={!answered || saving}>
            {saving ? "Saving…" : "See my work preferences"}
          </Button>
        ) : (
          <Button onClick={() => setIndex(index + 1)} disabled={!answered}>
            Next
          </Button>
        )}
      </div>
    </div>
  );
}
