"use client";

import { useCallback, useEffect, useState } from "react";
import { Check, Clock } from "lucide-react";
import { api, ApiError } from "@/lib/api-client";
import { readinessInfo, type Readiness } from "@/lib/careers/schema";
import { hoursOptions, phaseInfo, type HoursPerWeek, type PhaseId, type RoadmapProgress, type RoadmapTask, type StoredRoadmap } from "@/lib/roadmap/schema";
import { currentPhase, hoursLeft, nextTask, overallProgress, phaseProgress } from "@/lib/roadmap/progress";
import { cn } from "@/lib/cn";
import { Badge } from "@/components/ui/badge";
import { Button, ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ErrorState, LoadingState, Notice } from "@/components/ui/status";
import { WithdrawnNotice, type Withdrawal } from "@/components/ui/withdrawn-notice";
import { RoadmapTable } from "./roadmap-table";

type PathOption = { id: string; title: string; readiness: Readiness };
type RoadmapSummary = { id: string; pathId: string; pathTitle: string; hoursPerWeek: number; total: number; done: number };
type RoadmapResponse = {
  result: StoredRoadmap | null;
  progress: RoadmapProgress | null;
  paths?: PathOption[];
  roadmaps?: RoadmapSummary[];
  stale: boolean;
  /** Set when this was built on an account that was later disconnected. */
  withdrawn?: Withdrawal;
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
  const [savedAt, setSavedAt] = useState<number | null>(null);
  const [viewPhase, setViewPhase] = useState<PhaseId | null>(null);
  const [showTable, setShowTable] = useState(false);

  const load = useCallback(async (forPath?: string) => {
    setLoadError(null);
    try {
      const res = await api<RoadmapResponse>(`/api/analysis/roadmap${forPath ? `?pathId=${encodeURIComponent(forPath)}` : ""}`);
      setData(res);
      setPaths(res.paths ?? []);
      setRoadmaps(res.roadmaps ?? []);
      setPathId(res.result?.pathId ?? forPath ?? res.paths?.[0]?.id ?? null);
      setChoosing(!res.result && !!forPath);
      setViewPhase(null);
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
    // Keep the open phase still while ticking, so finishing a phase doesn't jump the page to the next one.
    if (data.result && !viewPhase) setViewPhase(currentPhase(data.result.roadmap, data.progress.done));
    const previous = data.progress;
    const next = done ? [...previous.done, taskId] : previous.done.filter((t) => t !== taskId);
    setData({ ...data, progress: { ...previous, done: next } });
    setSaving(taskId);
    setTickError(null);
    try {
      const res = await api<{ progress: RoadmapProgress }>("/api/analysis/roadmap/progress", { method: "PUT", body: { roadmapId: previous.roadmapId, taskId, done } });
      setData((d) => (d ? { ...d, progress: res.progress } : d));
      setSavedAt(Date.now());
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
        <strong className="font-semibold">Demo mode.</strong> Live AI isn&rsquo;t switched on, so this plan comes from simple rules.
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
        <p className="mt-1 text-sm text-muted">A small plan you keep up beats a big one you drop.</p>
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
          <Button variant="secondary" className="mt-4 h-auto min-h-10 max-w-full whitespace-normal py-2 text-center" onClick={() => makeOthers(missing)} title={`${hoursLabel(hours)} a week`}>
            Make the other {missing.length === 1 ? "roadmap" : `${missing.length} roadmaps`}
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
  const doneIds = data.progress?.done ?? [];
  const done = new Set(doneIds);
  const overall = overallProgress(roadmap, doneIds);
  const phases = phaseProgress(roadmap, doneIds);
  const next = nextTask(roadmap, doneIds);
  const openPhase = viewPhase ?? currentPhase(roadmap, doneIds);
  const phase = roadmap.phases.find((p) => p.phase === openPhase) ?? roadmap.phases[0];

  return (
    <div>
      {demoBanner}
      {errorPanel}
      {tabs}
      <WithdrawnNotice withdrawn={data.withdrawn} what="roadmap" kind="outdated" className="mb-4" />
      {data.stale ? (
        <Notice className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <span>Your career paths have changed since this roadmap was made.</span>
          <Button variant="secondary" onClick={() => setChoosing(true)}>
            Make a new roadmap
          </Button>
        </Notice>
      ) : null}

      <div className="rounded-[var(--radius-card)] bg-espresso p-6 text-ivory sm:p-8">
        <p className="label-caps text-terracotta">Your 90-day plan · {hoursLabel(hoursPerWeek)} a week</p>
        <h2 className="mt-2 font-display text-3xl text-ivory sm:text-4xl">{pathTitle}</h2>
        <div className="mt-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
            <span data-testid="roadmap-progress" className="font-semibold text-ivory">
              {overall.done} of {overall.total} tasks done · {overall.percent}%
            </span>
            <span className="text-beige">About {hoursLeft(roadmap, doneIds)} hours left</span>
          </div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-espresso-700" role="progressbar" aria-label="Roadmap progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={overall.percent}>
            <div className="h-full rounded-full bg-sage transition-all" style={{ width: `${overall.percent}%` }} />
          </div>
        </div>
      </div>

      <p role="status" aria-live="polite" className="mt-3 min-h-5 text-right text-xs text-muted">
        {saving ? "Saving…" : savedAt ? "Saved" : ""}
      </p>
      {tickError ? <div className="mb-4"><ErrorState title="Not saved" message={tickError} /></div> : null}

      {next ? (
        <div data-testid="next-action" className="rounded-[var(--radius-card)] border border-terracotta/40 bg-terracotta-50 p-5 sm:p-6">
          <p className="label-caps text-terracotta-700">Next task · Week {next.week} · {phaseInfo[next.phase].label}</p>
          <p className="mt-2 font-display text-2xl leading-tight text-espresso">{next.title}</p>
          <p className="mt-2 text-sm leading-relaxed text-espresso-700">{next.detail}</p>
          <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
            <span className="inline-flex items-center gap-1"><Clock className="size-3.5" aria-hidden /> {hoursLabel(next.hours)}</span>
            <span>You&rsquo;ll have: {next.output}</span>
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button onClick={() => toggle(next.id, true)} disabled={saving === next.id}>
              <Check className="size-4" aria-hidden /> Mark done
            </Button>
            {next.kind === "build" || next.kind === "share" ? (
              <ButtonLink href={`/proof-of-work?path=${encodeURIComponent(data.result.pathId)}`} variant="secondary">
                Project instructions
              </ButtonLink>
            ) : null}
          </div>
        </div>
      ) : (
        <Notice tone="sage">Every task is done. Well done! Add your work to Proof of Work and look at opportunities.</Notice>
      )}

      <div className="mt-10 grid grid-cols-3 gap-2" role="tablist" aria-label="Roadmap phases">
        {phases.map((p, i) => {
          const active = p.phase === phase.phase;
          const complete = p.total > 0 && p.done === p.total;
          return (
            <button
              key={p.phase}
              type="button"
              role="tab"
              aria-selected={active}
              aria-controls="roadmap-phase"
              data-phase-tab={p.phase}
              onClick={() => setViewPhase(p.phase)}
              className={cn(
                "rounded-[var(--radius-control)] border px-3 py-3 text-left transition-colors sm:px-4",
                active ? "border-espresso bg-espresso text-ivory" : "border-line bg-paper hover:border-line-strong",
              )}
            >
              <span className={cn("label-caps block text-[0.65rem]", active ? "text-terracotta" : "text-muted")}>Phase {i + 1}</span>
              <span className={cn("mt-1 block font-display text-lg leading-tight sm:text-2xl", active ? "text-ivory" : "text-espresso")}>{p.label}</span>
              <span className={cn("mt-1 flex items-center gap-1 text-xs", active ? "text-beige" : complete ? "text-sage-700" : "text-muted")}>
                {complete ? <Check className="size-3" aria-hidden /> : null}
                {p.done}/{p.total}
              </span>
            </button>
          );
        })}
      </div>

      <section id="roadmap-phase" role="tabpanel" data-phase={phase.phase} aria-label={`${phaseInfo[phase.phase].label}, ${phaseInfo[phase.phase].days}`}>
        <Card className="mt-3 p-5 sm:p-7">
          <p className="text-sm text-muted">{phaseInfo[phase.phase].days}</p>
          <p className="mt-1 leading-relaxed text-espresso">{phase.goal}</p>

          <ol className="mt-6 space-y-6">
            {phase.weeks.map((w) => (
              <li key={w.week}>
                <p className="text-sm font-semibold text-espresso">
                  Week {w.week} <span className="font-normal text-muted">· {w.focus}</span>
                </p>
                <ul className="mt-2 divide-y divide-line rounded-[var(--radius-control)] border border-line bg-paper">
                  {w.tasks.map((t) => (
                    <TaskRow key={t.id} task={t} checked={done.has(t.id)} busy={saving === t.id} onToggle={(v) => toggle(t.id, v)} />
                  ))}
                </ul>
              </li>
            ))}
          </ol>

          <p className="mt-6 rounded-[var(--radius-control)] bg-ivory px-4 py-3 text-sm text-espresso-700">
            <span className="font-semibold text-espresso">By the end: </span>
            {phase.milestone}
          </p>
        </Card>
      </section>

      <div className="mt-8 flex flex-col gap-4 rounded-[var(--radius-card)] bg-terracotta-deep p-6 text-ivory sm:flex-row sm:items-center sm:justify-between sm:p-8">
        <div>
          <p className="font-display text-2xl sm:text-3xl">Turn it into proof.</p>
          <p className="mt-1 text-sm text-beige">Practical projects you can show employers.</p>
        </div>
        <ButtonLink href={`/proof-of-work?path=${encodeURIComponent(data.result.pathId)}`} variant="inverse">
          See my projects
        </ButtonLink>
      </div>

      <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
        <button type="button" className="font-semibold text-terracotta-700 underline-offset-4 hover:underline" onClick={() => setChoosing(true)}>
          Change time or remake
        </button>
        <a href="/careers" className="font-semibold text-terracotta-700 underline-offset-4 hover:underline">My career paths</a>
        <button type="button" className="font-semibold text-muted underline-offset-4 hover:text-espresso hover:underline" aria-expanded={showTable} onClick={() => setShowTable((v) => !v)}>
          {showTable ? "Hide the whole plan" : "See the whole plan as a table"}
        </button>
      </div>
      {showTable ? (
        <div className="mt-4">
          <RoadmapTable roadmap={roadmap} />
        </div>
      ) : null}
      <p className="mt-6 text-xs text-muted">
        Made {new Date(createdAt).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}. Ninety days builds a solid start, not expertise.
        {removedClaims > 0 ? ` We left out ${removedClaims} step${removedClaims === 1 ? "" : "s"} that didn't fit your time, age or skills.` : ""}
      </p>
    </div>
  );
}

/** One task: tick box, title and time, with the instructions and expected result one tap away. */
function TaskRow({ task: t, checked, busy, onToggle }: { task: RoadmapTask; checked: boolean; busy: boolean; onToggle: (done: boolean) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <li data-task={t.id} className={cn("px-4 py-3", checked && "bg-sage/10")}>
      <div className="flex items-start gap-3">
        <label className="flex min-w-0 flex-1 cursor-pointer items-start gap-3">
          <input
            type="checkbox"
            className="peer sr-only"
            checked={checked}
            disabled={busy}
            onChange={(e) => onToggle(e.target.checked)}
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
          <span className={cn("font-medium leading-snug text-espresso", checked && "text-muted line-through decoration-sage/60")}>{t.title}</span>
        </label>
        <span className="shrink-0 whitespace-nowrap pt-0.5 text-xs text-muted">{hoursLabel(t.hours)}</span>
      </div>
      <button type="button" className="ml-8 mt-1 text-xs font-semibold text-terracotta-700 underline-offset-4 hover:underline" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
        {open ? "Hide" : "How to do it"}
      </button>
      {open ? (
        <div className="ml-8 mt-2 space-y-1.5 text-sm text-espresso-700">
          <p>{t.detail}</p>
          <p><span className="font-semibold text-espresso">You&rsquo;ll have: </span>{t.output}</p>
          <p className="flex flex-wrap gap-2 text-xs">
            <Badge tone="neutral">{kindLabel[t.kind]}</Badge>
            <Badge tone={t.skillKind === "gap" ? "terracotta" : "sage"}>{t.skillKind === "gap" ? "Building" : "Using"}: {t.skill}</Badge>
          </p>
        </div>
      ) : null}
    </li>
  );
}
