import { ADULT_ROUTE, cleanText as clean, flaggedText as flagged } from "@/lib/guards";
import { skillId } from "@/lib/skills/schema";
import { phaseIds, phaseInfo, roadmapSchema, type ModelRoadmap, type Roadmap, type RoadmapInput } from "./schema";

export type ValidatedRoadmap = { roadmap: Roadmap; removedClaims: number };

/**
 * Check a roadmap before it is shown:
 * - exactly three phases in order (learn, build, ready), each with its own four weeks
 * - every task is tied to one of the path's gaps or one of the person's matched skills
 * - each week fits the hours the person said they have (extra tasks are dropped)
 * - no pay figures, ability judgements or engagement numbers
 * - under-16s get no job or internship applications
 */
export function validateRoadmap(raw: ModelRoadmap, input: RoadmapInput): ValidatedRoadmap | null {
  let removed = 0;
  const gaps = new Map(input.path.gaps.map((g) => [skillId(g.name), g.name]));
  const have = new Map(input.haveSkills.map((n) => [skillId(n), n]));
  const under16 = input.ageBand === "under-16";

  const resolveSkill = (name: string): { skill: string; skillKind: "gap" | "have" } | null => {
    const key = skillId(name);
    if (gaps.has(key)) return { skill: gaps.get(key)!, skillKind: "gap" };
    if (have.has(key)) return { skill: have.get(key)!, skillKind: "have" };
    // Allow a small wording difference at the end, e.g. "Budgeting skills" for "Budgeting".
    for (const [k, v] of gaps) if (key.startsWith(k) || k.startsWith(key)) return { skill: v, skillKind: "gap" };
    for (const [k, v] of have) if (key.startsWith(k) || k.startsWith(key)) return { skill: v, skillKind: "have" };
    return null;
  };

  const phases: Roadmap["phases"] = [];
  for (const phaseId of phaseIds) {
    const rawPhase = raw.phases.find((p) => p.phase === phaseId);
    if (!rawPhase) return null;
    const [first, last] = phaseInfo[phaseId].weeks;
    const weeks: Roadmap["phases"][number]["weeks"] = [];
    const seenWeeks = new Set<number>();
    for (const w of [...rawPhase.weeks].sort((a, b) => a.week - b.week)) {
      const week = Math.round(w.week);
      if (week < first || week > last || seenWeeks.has(week)) {
        removed++;
        continue;
      }
      let budget = input.hoursPerWeek;
      const tasks: Roadmap["phases"][number]["weeks"][number]["tasks"] = [];
      for (const t of w.tasks) {
        const title = clean(t.title);
        const detail = clean(t.detail);
        const output = clean(t.output);
        const skill = resolveSkill(t.skill);
        const hours = Math.round(Math.min(Math.max(t.hours, 0.5), 10) * 2) / 2;
        const bad =
          !skill ||
          title.length < 3 ||
          detail.length < 10 ||
          output.length < 3 ||
          [title, detail, output].some(flagged) ||
          (under16 && (t.kind === "apply" || ADULT_ROUTE.test(`${title} ${detail}`)));
        if (bad || hours > budget || tasks.length === 3) {
          removed++;
          continue;
        }
        budget -= hours;
        tasks.push({ id: `w${week}-t${tasks.length + 1}`, title: title.slice(0, 100), detail: detail.slice(0, 400), kind: t.kind, hours, ...skill, output: output.slice(0, 200) });
      }
      if (!tasks.length) {
        removed++;
        continue;
      }
      seenWeeks.add(week);
      weeks.push({ week, focus: clean(w.focus).slice(0, 120) || `Week ${week}`, tasks });
    }
    const goal = clean(rawPhase.goal);
    const milestone = clean(rawPhase.milestone);
    if (weeks.length < 2 || goal.length < 10 || milestone.length < 10 || flagged(goal) || flagged(milestone)) return null;
    phases.push({ phase: phaseId, goal: goal.slice(0, 300), milestone: milestone.slice(0, 300), weeks });
  }

  let intro = clean(raw.intro).slice(0, 600);
  if (intro.length < 10 || flagged(intro)) {
    removed++;
    intro = `A 90-day plan towards ${input.path.title.toLowerCase()}, built around the skills you have and the ones to build.`;
  }
  const parsed = roadmapSchema.safeParse({ intro, phases });
  return parsed.success ? { roadmap: parsed.data, removedClaims: removed } : null;
}
