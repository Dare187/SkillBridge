import { phaseInfo, type PhaseId, type Roadmap } from "./schema";

/** Pure helpers for the roadmap page: progress per phase, overall, and which phase to open first. */

export type PhaseProgress = { phase: PhaseId; label: string; days: string; done: number; total: number };

export function phaseProgress(roadmap: Roadmap, done: Iterable<string>): PhaseProgress[] {
  const ticked = new Set(done);
  return roadmap.phases.map((p) => {
    const tasks = p.weeks.flatMap((w) => w.tasks);
    return { phase: p.phase, label: phaseInfo[p.phase].label, days: phaseInfo[p.phase].days, done: tasks.filter((t) => ticked.has(t.id)).length, total: tasks.length };
  });
}

export function overallProgress(roadmap: Roadmap, done: Iterable<string>): { done: number; total: number; percent: number } {
  const parts = phaseProgress(roadmap, done);
  const d = parts.reduce((n, p) => n + p.done, 0);
  const total = parts.reduce((n, p) => n + p.total, 0);
  return { done: d, total, percent: total ? Math.round((d / total) * 100) : 0 };
}

/** The first task not yet ticked, in plan order, with its week and phase. */
export function nextTask(roadmap: Roadmap, done: Iterable<string>) {
  const ticked = new Set(done);
  for (const p of roadmap.phases)
    for (const w of p.weeks)
      for (const t of w.tasks) if (!ticked.has(t.id)) return { ...t, week: w.week, phase: p.phase };
  return null;
}

/** The phase to open: the one holding the next task, or the last phase once everything is ticked. */
export function currentPhase(roadmap: Roadmap, done: Iterable<string>): PhaseId {
  return nextTask(roadmap, done)?.phase ?? roadmap.phases[roadmap.phases.length - 1].phase;
}

/** Hours left across unticked tasks, rounded to the nearest half hour. */
export function hoursLeft(roadmap: Roadmap, done: Iterable<string>): number {
  const ticked = new Set(done);
  const h = roadmap.phases.flatMap((p) => p.weeks.flatMap((w) => w.tasks)).filter((t) => !ticked.has(t.id)).reduce((n, t) => n + t.hours, 0);
  return Math.round(h * 2) / 2;
}
