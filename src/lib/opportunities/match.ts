import type { AgeBand } from "@/lib/about/schema";
import { catalogue, type Opportunity, type OpportunityType } from "./catalogue";

export type MatchInput = {
  paths: Array<{ id: string; title: string; area: string; gaps: string[]; skills: string[] }>;
  /** All the person's skill names. */
  skills: string[];
  interests: string[];
  ageBand: AgeBand | null;
};

export type MatchReason = { kind: "path" | "builds" | "uses" | "interest"; text: string };
export type MatchedOpportunity = Opportunity & { score: number; reasons: MatchReason[]; pathId: string | null };

const STOP = new Set(["skills", "skill", "basic", "basics", "and", "the", "with", "for", "work", "working", "general", "good", "using"]);
const stem = (w: string) => w.replace(/(ings|ing|ers|er|es|s)$/, "");
const words = (t: string) =>
  new Set(
    t
      .toLowerCase()
      .split(/[^a-z]+/)
      .filter((w) => w.length >= 4 && !STOP.has(w))
      .map(stem),
  );
/**
 * Two skill names match when every meaningful word of one appears in the other, so "Digital skills"
 * matches "basic digital skills" and "Communication" matches "written communication", but
 * "Lesson planning" does not match "event planning".
 */
const overlaps = (a: string, b: string) => {
  const wa = words(a);
  const wb = words(b);
  if (!wa.size || !wb.size) return false;
  const [small, big] = wa.size <= wb.size ? [wa, wb] : [wb, wa];
  for (const w of small) if (!big.has(w)) return false;
  return true;
};

/** Which listings someone of this age can see. Under-16s see learning and community only. */
export function allowedForAge(o: Opportunity, ageBand: AgeBand | null): boolean {
  if (ageBand === "under-16") return o.minAge === "any" && (o.type === "training" || o.type === "community" || o.type === "mentor" || o.type === "church");
  if (ageBand === "16-17") return o.minAge !== "18+";
  return true;
}

/**
 * Rank listings by how well they fit the person's career paths, skills and gaps. Every reason shown
 * comes from their own results; listings with no reason at all are left out.
 */
export function matchOpportunities(input: MatchInput, list: Opportunity[] = catalogue): MatchedOpportunity[] {
  const out: MatchedOpportunity[] = [];
  for (const o of list) {
    if (!allowedForAge(o, input.ageBand)) continue;
    const reasons: MatchReason[] = [];
    let score = 0;
    let pathId: string | null = null;

    const path = input.paths.find((p) => (o.areas as string[]).includes(p.area));
    if (path) {
      score += 3;
      pathId = path.id;
      reasons.push({ kind: "path", text: `Fits your path: ${path.title}` });
    }
    const gaps = [...new Set(input.paths.flatMap((p) => p.gaps))].filter((g) => o.skills.some((s) => overlaps(g, s)));
    if (gaps.length) {
      score += 2 + Math.min(gaps.length - 1, 2);
      reasons.push({ kind: "builds", text: `Helps you build: ${gaps.slice(0, 2).join(", ")}` });
    }
    const uses = input.skills.filter((k) => o.skills.some((s) => overlaps(k, s)));
    if (uses.length) {
      score += 1 + Math.min(uses.length - 1, 2);
      reasons.push({ kind: "uses", text: `Uses your skills: ${uses.slice(0, 2).join(", ")}` });
    }
    if (!path && input.interests.some((i) => (o.areas as string[]).includes(i))) {
      score += 1;
      reasons.push({ kind: "interest", text: "In an area you're interested in" });
    }
    // Interests alone count only before there are career paths to match against.
    const interestOnly = !input.paths.length && reasons.some((r) => r.kind === "interest");
    if (path || gaps.length || uses.length || interestOnly) out.push({ ...o, score, reasons, pathId });
  }
  return out.sort((a, b) => b.score - a.score || a.title.localeCompare(b.title));
}

export const countByType = (items: MatchedOpportunity[]) =>
  items.reduce<Partial<Record<OpportunityType, number>>>((acc, o) => ({ ...acc, [o.type]: (acc[o.type] ?? 0) + 1 }), {});
