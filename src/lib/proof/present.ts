import type { Project, ProofEntry } from "./schema";
import { isCompleted } from "./schema";

const list = (items: string[]) =>
  items.length <= 1 ? (items[0] ?? "") : `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;

/**
 * One plain line on what a project shows an employer. Built only from the project's checked skills
 * (each was matched to the person's own skills or the path's gaps), so it never claims anything new.
 */
export function demonstrates(p: Pick<Project, "skills">): string {
  const using = p.skills.filter((s) => s.skillKind === "have").map((s) => s.skill.toLowerCase());
  const building = p.skills.filter((s) => s.skillKind === "gap").map((s) => s.skill.toLowerCase());
  if (using.length && building.length) return `Shows you can use ${list(using)}, and that you're building ${list(building)}.`;
  if (using.length) return `Shows you can use ${list(using)} in real work.`;
  return `Shows you're building ${list(building)}.`;
}

export type ProofStats = { total: number; done: number; started: number; percent: number };

export function proofStats(projects: Pick<Project, "id">[], proof: Record<string, Pick<ProofEntry, "status" | "note" | "link" | "uploadIds"> | undefined>): ProofStats {
  const total = projects.length;
  const done = projects.filter((p) => proof[p.id] && isCompleted(proof[p.id]!)).length;
  const started = projects.filter((p) => proof[p.id]?.status === "in-progress").length;
  return { total, done, started, percent: total ? Math.round((done / total) * 100) : 0 };
}

/** A path id from the URL is used only if it is one of the person's own career paths. */
export function trustedPathId(requested: string | null | undefined, paths: Array<{ id: string }>): string | null {
  return requested && paths.some((p) => p.id === requested) ? requested : null;
}
