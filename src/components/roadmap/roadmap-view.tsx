"use client";

import { useCallback, useEffect, useState } from "react";
import { Check } from "lucide-react";
import { api, ApiError } from "@/lib/api-client";
import { readinessInfo, type Readiness } from "@/lib/careers/schema";
import { hoursOptions, phaseInfo, type HoursPerWeek, type RoadmapProgress, type StoredRoadmap } from "@/lib/roadmap/schema";
import { cn } from "@/lib/cn";
import { Badge } from "@/components/ui/badge";
import { Button, ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ErrorState, LoadingState, Notice } from "@/components/ui/status";
import { RoadmapTable } from "./roadmap-table";

type PathOption = { id: string; title: string; readiness: Readiness };
type RoadmapSummary = { id: string; pathId: string; pathTitle: string; hoursPerWeek: number; total: number; done: number };
type RoadmapResponse = {
  result: StoredRoadmap | null;
  progress: RoadmapProgress | null;
  paths?: PathOption[];
  roadmaps?: RoadmapSummary[];
  stale: boolean;
  mode: "live" | "demo";
};

const progressMessages = [
  "Ordering the skills to build…",
  "Planning a small project you can show…",
  "Fitting it to your weekly time…",
  "Adding steps towards opportunities…",
];
const kindLabel = { learn: "Learn", practise: "Practise", build: "Build", share: "Share", apply: "Apply" } as const;
const hoursLabel = (h: number) => `${h} hour${h === 1 ? "" : "s"}`;

export function RoadmapView() {
  const [data, setData] = useState<RoadmapResponse | null>(null);
  const [paths, setPaths] = useState<PathOption[]>([]);
  const [roadmaps, setRoadmaps] = useState<RoadmapSummary[]>([]);
  const [batch, setBatch] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [running, setRunning] = useState(false);
  const [runError, setRunError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);
  const [choosing, setChoosing] = useState(false);
  const [pathId, setPathId] = useState<string | null>(null);
  const [hours, setHours] = useState<HoursPerWeek>(4);
  const [saving, setSaving] = useState<string | null>(null);
  const [tickError, setTickError] = useState<string | null>(null);

  const load = useCallback(async (forPath?: string) => {
    setLoadError(null);
    try {
      const res = await api<RoadmapResponse>(`/api/analysis/roadmap${forPath ? `?pathId=${encodeURIComponent(forPath)}` : ""}`);
      setData(res);
      setPaths(res.paths ?? []);
      setRoadmaps(res.roadmaps ?? []);
      setPathId(res.result?.pathId ?? forPath ?? res.paths?.[0]?.id ?? null);
      setChoosing(!res.result && !!forPath);
      if (res.result) setHours(res.result.hoursPerWeek);
    } catch (e) {
      setLoadError(e instanceof ApiError ? e.message : "We couldn't load your roadmap.");
    }
  }, []);

  useEffect(() => {
    // Arriving from "Choose this career" (/roadmap?path=<id>) opens that career, ready to plan.
    const chosen = new URLSearchParams(window.location.search).get("path") ?? undefined;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial data load
    void load(chosen);
  }, [load]);

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setTick((t) => t + 1), 4000);
    return () => clearInterval(id);
  }, [running]);

  async function run(force: boolean) {
    if (!pathId) return;
    setRunning(true);
    setRunError(null);
    setTick(0);
    try {
      await api<RoadmapResponse>("/api/analysis/roadmap", { method: "POST", body: { pathId, hoursPerWeek: hours, force } });
      await load(pathId);
    } catch (e) {
      setRunError(e instanceof ApiError ? e.message : "Something went wrong. Please try again.");
    } finally {
      setRunning(false);
    }
  }

  /** Make a roadmap for every path that doesn't have one yet, one after another, at the same weekly time. */
  async function makeOthers(missing: PathOption[]) {
    setRunning(true);
    setRunError(null);
    setTick(0);
    try {
      for (const p of missing) {
        setBatch(p.title);
        await api<RoadmapResponse>("/api/analysis/roadmap", { method: "POST", body: { pathId: p.id, hoursPerWeek: hours, force: false } });
      }
      await load(data?.result?.pathId);
    } catch (e) {
      setRunError(e instanceof ApiError ? e.message : "Something went wrong. Please try again.");
      await load(data?.result?.pathId);
    } finally {
      setBatch(null);
      setRunning(false);
    }
  }

  async function toggle(taskId: string, done: boolean) {
    if (!data?.progress) return;
    const previous = data.progress;
    const next = done ? [...previous.done, taskId] : previous.done.filter((t) => t !== taskId);
    setData({ ...data, progress: { ...previous, done: next } });
    setSaving(taskId);
    setTickError(null);
    try {
      const res = await api<{ progress: RoadmapProgress }>("/api/analysis/roadmap/progress", { method: "PUT", body: { roadmapId: previous.roadmapId, taskId, done } });
      setData((d) => (d ? { ...d, progress: res.progress } : d));
    } catch (e) {
      setData((d) => (d ? { ...d, progress: previous } : d));
      setTickError(e instanceof ApiError ? e.message : "That didn't save. Please try again.");
    } finally {
      setSaving(null);
    }
  }

  if (loadError) return <ErrorState message={loadError} action={<Button onClick={() => load()}>Try again</Button>} />;
  if (!data) return <LoadingState message="Loading…" />;

  if (!paths.length && !data.result) {
    return (
      <Notice className="max-w-xl">
        <p>First see your career paths. Your roadmap is built for one of them.</p>
        <ButtonLink href="/careers" className="mt-4">
          See my career paths
        </ButtonLink>
      </Notice>
    );
  }

  const demoBanner =
    data.mode === "demo" ? (
      <Notice tone="gold" className="mb-8">
        <strong className="font-semibold">Demo roadmap.</strong> The AI isn&rsquo;t connected yet, so this plan comes
        from simple rules. Once the AI key is added, you&rsquo;ll get a more personal plan.
      </Notice>
    ) : null;

  if (running) {
    return (
      <div className="max-w-xl">
        {demoBanner}
        <Card className="p-8 text-center">
          <div className="mx-auto size-10 animate-spin rounded-full border-2 border-beige border-t-terracotta" aria-hidden />
          <p role="status" aria-live="polite" className="mt-6 font-display text-3xl">
            {progressMessages[tick % progressMessages.length]}
          </p>
          <p className="mt-3 text-sm text-muted">{batch ? `Now: ${batch}. ` : ""}This can take up to a minute.</p>
        </Card>
      </div>
    );
  }

  const errorPanel = runError ? (
    <div className="mb-8">
      <ErrorState title="That didn't finish" message={runError} action={<Button onClick={() => run(true)}>Try again</Button>} />
    </div>
  ) : null;

  const picker = (
    <Card className="p-6 sm:p-8">
      <fieldset>
        <legend className="font-display text-3xl">Which path?</legend>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {paths.map((p) => (
            <label
              key={p.id}
              className={cn(
                "flex cursor-pointer flex-col gap-2 rounded-[var(--radius-control)] border p-4 transition-colors",
                pathId === p.id ? "border-terracotta bg-terracotta/10" : "border-line bg-paper hover:border-taupe",
              )}
            >
              <span className="flex items-center gap-2">
                <input type="radio" name="path" value={p.id} checked={pathId === p.id} onChange={() => setPathId(p.id)} className="accent-terracotta" />
                <span className="font-semibold text-espresso">{p.title}</span>
              </span>
              <span className="text-xs text-muted">{readinessInfo[p.readiness].label}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="mt-8">
        <legend className="font-display text-3xl">How much time each week?</legend>
        <p className="mt-1 text-sm text-muted">Be honest. A small plan you keep up beats a big one you drop.</p>
        <div className="mt-4 flex flex-wrap gap-3">
          {hoursOptions.map((h) => (
            <label
              key={h}
              className={cn(
                "cursor-pointer rounded-full border px-5 py-2 text-sm transition-colors",
                hours === h ? "border-terracotta bg-terracotta/10 font-semibold text-espresso" : "border-line bg-paper text-espresso-700 hover:border-taupe",
              )}
            >
              <input type="radio" name="hours" value={h} checked={hours === h} onChange={() => setHours(h)} className="sr-only" />
              {hoursLabel(h)}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="mt-8 flex flex-wrap gap-3">
        <Button size="lg" onClick={() => run(false)} disabled={!pathId}>
          Make my roadmap
        </Button>
        {data.result ? (
          <Button size="lg" variant="secondary" onClick={() => setChoosing(false)}>
            Cancel
          </Button>
        ) : null}
      </div>
    </Card>
  );

  const roadmapFor = new Map(roadmaps.map((r) => [r.pathId, r]));
  const missing = paths.filter((p) => !roadmapFor.has(p.id));
  const tabs =
    paths.length > 1 && roadmaps.length ? (
      <nav aria-label="Roadmaps by career path" className="mb-8">
        <p className="label-caps text-muted">A roadmap for each career path</p>
        <div className="mt-3 flex flex-wrap gap-2" role="tablist">
          {paths.map((p) => {
            const r = roadmapFor.get(p.id);
            const active = (choosing ? pathId : data.result?.pathId) === p.id;
            return (
              <button
                key={p.id}
                type="button"
                role="tab"
                aria-selected={active}
                data-path-tab={p.id}
                onClick={() => (r ? load(p.id) : (setPathId(p.id), setChoosing(true)))}
                className={cn(
                  "rounded-full border px-4 py-2 text-sm transition-colors",
                  active ? "border-terracotta bg-terracotta/10 font-semibold text-espresso" : "border-line bg-paper text-espresso-700 hover:border-taupe",
                )}
              >
                {p.title}
                <span className="ml-2 text-xs text-muted">{r ? `${r.done}/${r.total}` : "Not made yet"}</span>
              </button>
            );
          })}
        </div>
        {missing.length && data.result && !choosing ? (
          <Button variant="secondary" className="mt-4" onClick={() => makeOthers(missing)}>
            Make the other {missing.length === 1 ? "roadmap" : `${missing.length} roadmaps`} ({hoursLabel(hours)} a week)
          </Button>
        ) : null}
      </nav>
    ) : null;

  if (!data.result || choosing) {
    return (
      <div className="max-w-4xl">
        {demoBanner}
        {errorPanel}
        {tabs}
        {data.result && roadmapFor.has(pathId ?? "") ? (
          <Notice className="mb-6">A new roadmap for this path starts its progress again.</Notice>
        ) : null}
        {picker}
      </div>
    );
  }

  const { roadmap, pathTitle, hoursPerWeek, removedClaims, createdAt } = data.result;
  const done = new Set(data.progress?.done ?? []);
  const allTasks = roadmap.phases.flatMap((p) => p.weeks.flatMap((w) => w.tasks));
  const doneCount = allTasks.filter((t) => done.has(t.id)).length;
  const percent = allTasks.length ? Math.round((doneCount / allTasks.length) * 100) : 0;

  return (
    <div>
      {demoBanner}
      {errorPanel}
      {tabs}
      {data.stale ? (
        <Notice className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <span>Your career paths have changed since this roadmap was made.</span>
          <Button variant="secondary" onClick={() => setChoosing(true)}>
            Make a new roadmap
          </Button>
        </Notice>
      ) : null}

      <div className="rounded-[var(--radius-card)] bg-espresso p-8 text-ivory sm:p-10">
        <p className="label-caps text-terracotta">Your roadmap · {hoursLabel(hoursPerWeek)} a week</p>
        <h2 className="mt-3 font-display text-4xl text-ivory sm:text-5xl">{pathTitle}</h2>
        <p className="mt-4 max-w-3xl text-lg leading-relaxed text-beige">{roadmap.intro}</p>
        <div className="mt-8 max-w-xl">
          <div className="flex items-baseline justify-between text-sm">
            <span className="text-beige">Progress</span>
            <span data-testid="roadmap-progress" className="font-semibold text-ivory">
              {doneCount} of {allTasks.length} tasks · {percent}%
            </span>
          </div>
          <div
            className="mt-2 h-2 overflow-hidden rounded-full bg-espresso-700"
            role="progressbar"
            aria-label="Roadmap progress"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={percent}
          >
            <div className="h-full rounded-full bg-sage transition-all" style={{ width: `${percent}%` }} />
          </div>
        </div>
      </div>

      {tickError ? <div className="mt-6"><ErrorState title="Not saved" message={tickError} /></div> : null}

      {(() => {
        const next = roadmap.phases.flatMap((p) => p.weeks.flatMap((w) => w.tasks.map((t) => ({ ...t, week: w.week })))).find((t) => !done.has(t.id));
        if (!next) return <Notice tone="gold" className="mt-6">Every task is ticked. Well done: add your work to Proof of Work and look at opportunities.</Notice>;
        return (
          <div data-testid="next-action" className="mt-6 flex flex-col gap-4 rounded-[var(--radius-card)] border border-terracotta/40 bg-terracotta-50 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="label-caps text-terracotta-700">Next recommended action · Week {next.week}</p>
              <p className="mt-1 font-semibold text-espresso">{next.title}</p>
              <p className="mt-1 text-sm text-espresso-700">{next.detail}</p>
            </div>
            <div className="flex shrink-0 flex-wrap gap-2">
              {next.kind === "build" || next.kind === "share" ? (
                <ButtonLink href="/proof-of-work" variant="secondary">
                  Project instructions
                </ButtonLink>
              ) : null}
              <Button onClick={() => toggle(next.id, true)} disabled={saving === next.id}>
                Mark done
              </Button>
            </div>
          </div>
        );
      })()}

      <details className="mt-8 group">
        <summary className="cursor-pointer text-sm font-semibold text-terracotta-700">See the plan as a table</summary>
        <div className="mt-4">
          <RoadmapTable roadmap={roadmap} />
        </div>
      </details>
      <p className="mt-6 max-w-3xl text-sm text-muted">
        Ninety days builds a solid start, not expertise. Keep going after the plan ends, and pick roles that match where you really are.
      </p>

      <ol className="mt-10 space-y-10">
        {roadmap.phases.map((phase, i) => {
          const info = phaseInfo[phase.phase];
          const phaseTasks = phase.weeks.flatMap((w) => w.tasks);
          const phaseDone = phaseTasks.every((t) => done.has(t.id));
          return (
            <li key={phase.phase} data-phase={phase.phase}>
              <Card className="p-6 sm:p-8">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <p className="label-caps text-terracotta-700">
                      Phase {i + 1} · {info.days}
                    </p>
                    <h3 className="mt-2 font-display text-4xl">{info.label}</h3>
                  </div>
                  {phaseDone ? <Badge tone="sage">Completed</Badge> : null}
                </div>
                <p className="mt-3 max-w-3xl leading-relaxed text-espresso-700">{phase.goal}</p>

                <ol className="mt-8 space-y-6">
                  {phase.weeks.map((w) => (
                    <li key={w.week} className="border-l-2 border-beige pl-5">
                      <p className="text-sm font-semibold text-espresso">
                        Week {w.week} <span className="font-normal text-muted">· {w.focus}</span>
                      </p>
                      <ul className="mt-3 space-y-3">
                        {w.tasks.map((t) => {
                          const checked = done.has(t.id);
                          return (
                            <li key={t.id} data-task={t.id}>
                              <label
                                className={cn(
                                  "flex cursor-pointer gap-4 rounded-[var(--radius-control)] border p-4 transition-colors",
                                  checked ? "border-sage/50 bg-sage/10" : "border-line bg-paper hover:border-taupe",
                                )}
                              >
                                <input
                                  type="checkbox"
                                  className="peer sr-only"
                                  checked={checked}
                                  disabled={saving === t.id}
                                  onChange={(e) => toggle(t.id, e.target.checked)}
                                  aria-label={`Mark "${t.title}" as done`}
                                />
                                <span
                                  aria-hidden
                                  className={cn(
                                    "mt-0.5 flex size-5 shrink-0 items-center justify-center rounded border peer-focus-visible:ring-2 peer-focus-visible:ring-terracotta",
                                    checked ? "border-sage bg-sage text-white" : "border-taupe bg-white",
                                  )}
                                >
                                  {checked ? <Check className="size-3.5" /> : null}
                                </span>
                                <span className="min-w-0">
                                  <span className={cn("block font-semibold text-espresso", checked && "line-through decoration-sage/60")}>{t.title}</span>
                                  <span className="mt-1 block text-sm leading-relaxed text-espresso-700">{t.detail}</span>
                                  <span className="mt-2 flex flex-wrap items-center gap-2 text-xs text-muted">
                                    <Badge tone="neutral">{kindLabel[t.kind]}</Badge>
                                    <Badge tone={t.skillKind === "gap" ? "terracotta" : "sage"}>
                                      {t.skillKind === "gap" ? "Building" : "Using"}: {t.skill}
                                    </Badge>
                                    <span>{hoursLabel(t.hours)}</span>
                                    <span>· You&rsquo;ll have: {t.output}</span>
                                  </span>
                                </span>
                              </label>
                            </li>
                          );
                        })}
                      </ul>
                    </li>
                  ))}
                </ol>

                <div className="mt-8 rounded-[var(--radius-control)] bg-ivory p-4 text-sm text-espresso-700">
                  <p>
                    <span className="font-semibold text-espresso">Milestone: </span>
                    {phase.milestone}
                  </p>
                  {phase.successIndicators.length ? (
                    <div className="mt-2">
                      <span className="font-semibold text-espresso">You&rsquo;ll know it&rsquo;s working when: </span>
                      <ul className="mt-1 list-disc pl-5">
                        {phase.successIndicators.map((t) => (
                          <li key={t}>{t}</li>
                        ))}
                      </ul>
                    </div>
                  ) : null}
                </div>
              </Card>
            </li>
          );
        })}
      </ol>

      <div className="mt-10 flex flex-col gap-4 border-t border-line pt-8 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-muted">
          Made {new Date(createdAt).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}.
          {removedClaims > 0
            ? ` We left out ${removedClaims} step${removedClaims === 1 ? "" : "s"} that didn't fit your time, age or skills.`
            : ""}
        </p>
        <div className="flex flex-wrap gap-3">
          <ButtonLink href="/careers" variant="secondary">
            My career paths
          </ButtonLink>
          <ButtonLink href="/report" variant="secondary">
            Full career report
          </ButtonLink>
          <Button variant="secondary" onClick={() => setChoosing(true)}>
            Change time or remake
          </Button>
        </div>
      </div>
      <div className="mt-8 flex flex-col items-start gap-4 rounded-[var(--radius-card)] bg-terracotta-deep p-8 text-ivory sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="font-display text-3xl">Turn it into proof.</p>
          <p className="mt-1 text-sm text-beige">Practical projects for your Build phase, with proof you can show employers.</p>
        </div>
        <ButtonLink href="/proof-of-work" variant="inverse">
          See my projects
        </ButtonLink>
      </div>
    </div>
  );
}
