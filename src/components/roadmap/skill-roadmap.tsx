"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, MonitorSmartphone } from "lucide-react";
import { api, ApiError } from "@/lib/api-client";
import { cn } from "@/lib/cn";
import { daysLabel } from "@/lib/learn/plan";
import { STANDARD_MINUTES, type MinutesPerDay } from "@/lib/learn/schema";
import type { LearnRoadmap, TrackCard } from "@/lib/server/learn-service";
import { ProgressBar } from "@/components/learn/progress-bar";
import { RequestSkill } from "@/components/learn/request-skill";
import { TimePicker } from "@/components/learn/time-picker";
import { Badge } from "@/components/ui/badge";
import { Button, ButtonLink } from "@/components/ui/button";
import { Card, Eyebrow } from "@/components/ui/card";
import { ErrorState, LoadingState, Notice } from "@/components/ui/status";

type Data = { roadmap: LearnRoadmap | null; tracks: TrackCard[]; career: { title: string; trackId: string | null } | null };

export function SkillRoadmap() {
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [choosing, setChoosing] = useState(false);
  const [saving, setSaving] = useState<string | null>(null);
  /** The daily time just picked, shown straight away while it saves. */
  const [picked, setPicked] = useState<MinutesPerDay | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      // Arriving from "Choose this career" (/roadmap?path=<career id>).
      const career = new URLSearchParams(window.location.search).get("path");
      const d = await api<Data>(`/api/learn/roadmap${career ? `?path=${encodeURIComponent(career)}` : ""}`);
      setData(d);
      setChoosing(!d.roadmap || (!!d.career && d.career.trackId !== d.roadmap.id));
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "We couldn't load your roadmap.");
    }
  }, []);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial data load
    void load();
  }, [load]);

  async function choose(trackId: string, minutesPerDay: MinutesPerDay) {
    setSaving(trackId);
    setSaveError(null);
    try {
      const { roadmap } = await api<{ roadmap: LearnRoadmap }>("/api/learn/roadmap", { method: "POST", body: { trackId, minutesPerDay } });
      setData((d) => d && { ...d, roadmap });
      setChoosing(false);
    } catch (e) {
      setSaveError(e instanceof ApiError ? e.message : "That didn't save. Please try again.");
    } finally {
      setSaving(null);
      setPicked(null);
    }
  }

  if (error) return <ErrorState message={error} action={<Button onClick={load}>Try again</Button>} />;
  if (!data) return <LoadingState message="Loading your roadmap…" />;
  const problem = saveError ? <p role="alert" className="mb-6 text-sm font-medium text-danger">{saveError}</p> : null;
  const { roadmap, tracks, career } = data;

  if (choosing || !roadmap) {
    const match = tracks.find((t) => t.id === career?.trackId);
    const list = match ? [match, ...tracks.filter((t) => t !== match)] : tracks;
    return (
      <div>
        {problem}
        {career ? (
          <Notice tone={match ? "sage" : "neutral"} className="mb-6">
            {match ? (
              <>
                For <strong className="font-semibold">{career.title}</strong>, start with {match.name.toLowerCase()}.
              </>
            ) : (
              <>
                We don&rsquo;t have a roadmap for <strong className="font-semibold">{career.title}</strong> yet. Ask for it below, or start one of these now.
              </>
            )}
          </Notice>
        ) : null}
        <ul className="grid gap-6 md:grid-cols-2">
          {list.map((t) => (
            <li key={t.id} data-track={t.id}>
              <Card className={cn("flex h-full flex-col", t === match && "border-sage")}>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <h2 className="font-display text-3xl">{t.name}</h2>
                  {t.suggestedFor ? <Badge tone="sage">Fits: {t.suggestedFor}</Badge> : null}
                </div>
                <p className="mt-2 text-sm text-espresso-700">{t.summary}</p>
                <p className="mt-4 text-espresso">
                  <strong className="font-semibold">{t.standardDays} days</strong> <span className="text-sm text-muted">at the recommended 1 hour a day</span>
                </p>
                <ol className="mt-3 flex flex-wrap gap-2" aria-label="Skills in order">
                  {t.skills.map((s) => (
                    <li key={s.id}>
                      <Badge tone="neutral">{s.name}</Badge>
                    </li>
                  ))}
                </ol>
                <p className="mt-4 flex items-start gap-2 text-sm text-muted">
                  <MonitorSmartphone className="mt-0.5 size-4 shrink-0" aria-hidden /> {t.devices}
                </p>
                <div className="mt-auto pt-6">
                  <Button loading={saving === t.id} disabled={!!saving} onClick={() => choose(t.id, roadmap?.minutesPerDay ?? STANDARD_MINUTES)} variant={!match || t === match ? "primary" : "secondary"}>
                    Choose this
                  </Button>
                </div>
              </Card>
            </li>
          ))}
        </ul>
        {roadmap ? (
          <button type="button" onClick={() => setChoosing(false)} className="mt-6 text-sm font-semibold text-terracotta-700 underline-offset-4 hover:underline">
            Keep {roadmap.name.toLowerCase()}
          </button>
        ) : null}
        <p className="mt-6 text-sm text-espresso-700">
          Only need one skill?{" "}
          <Link href="/learn" className="font-semibold text-terracotta-700 underline underline-offset-4">
            See every skill
          </Link>
        </p>
        <RequestSkill initial={career && !match ? career.title : ""} />
      </div>
    );
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_20rem] lg:items-start">
      <aside className="space-y-6 lg:order-2">
        <Card>
          <TimePicker
            value={picked ?? roadmap.minutesPerDay}
            days={roadmap.days}
            disabled={!!saving}
            onChange={(m) => {
              setPicked(m);
              void choose(roadmap.id, m);
            }}
          />
          <ProgressBar done={roadmap.done} total={roadmap.steps} className="mt-6" />
          <p className="mt-4 text-xs text-muted">Times are estimates. If you miss a day, carry on where you stopped.</p>
        </Card>
        <button type="button" onClick={() => setChoosing(true)} className="text-sm font-semibold text-terracotta-700 underline-offset-4 hover:underline">
          Choose another skill set
        </button>
      </aside>
      <div className="lg:order-1">
        {problem}
        <h2 className="font-display text-4xl" data-testid="roadmap-title">
          {roadmap.name}: {roadmap.totalDays} days
        </h2>
        <p className="mt-2 text-espresso-700">At the end: {roadmap.outcome.charAt(0).toLowerCase() + roadmap.outcome.slice(1)}</p>
        {roadmap.now ? (
          <Card className="mt-6 border-terracotta/40" data-testid="roadmap-now">
            <Eyebrow>
              Next step · {daysLabel(roadmap.now.days)}
            </Eyebrow>
            <p className="mt-2 text-xl font-semibold text-espresso">{roadmap.now.step}</p>
            <p className="mt-1 text-sm text-muted">
              {roadmap.now.skill} · about {roadmap.now.minutes} minutes
            </p>
            <ButtonLink href={`/learn/${roadmap.now.skillId}`} className="mt-5">
              Go to this step <ArrowRight aria-hidden />
            </ButtonLink>
          </Card>
        ) : (
          <Notice tone="sage" className="mt-6">
            <p className="font-display text-2xl">You completed the whole roadmap.</p>
            <ButtonLink href="/proof-of-work" variant="secondary" className="mt-4">
              Build proof of work
            </ButtonLink>
          </Notice>
        )}
        <ol className="mt-8 space-y-4">
          {roadmap.skills.map((s, i) => (
            <li key={s.id} data-skill={s.id} data-state={s.state} className={cn("flex items-start gap-4 rounded-[var(--radius-card)] border px-5 py-4", s.state === "current" ? "border-terracotta/40 bg-paper" : s.state === "done" ? "border-line bg-paper" : "border-line bg-sand/50")}>
              <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-full border text-sm font-semibold", s.state === "done" ? "border-sage bg-sage-100 text-sage-700" : s.state === "current" ? "border-terracotta bg-terracotta-50 text-terracotta-700" : "border-line bg-sand text-muted")}>
                {s.state === "done" ? <Check className="size-4" aria-label="Completed" /> : i + 1}
              </span>
              <div className="min-w-0 flex-1">
                {s.state === "next" ? (
                  <p className="text-lg font-semibold text-espresso-700">{s.name}</p>
                ) : (
                  <Link href={`/learn/${s.id}`} className="text-lg font-semibold text-espresso underline-offset-4 hover:underline">
                    {s.name}
                  </Link>
                )}
                <p className="text-sm text-muted">
                  {daysLabel(s.days)} · {s.done} of {s.steps} steps completed
                </p>
                <p className="mt-2 text-sm text-espresso-700">{s.outcome}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
