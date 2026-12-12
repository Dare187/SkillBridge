import { ADULT_ROUTE, cleanText as clean, flaggedText, OVERCLAIM } from "@/lib/guards";

const flagged = (t: string) => flaggedText(t) || OVERCLAIM.test(t);
import { skillResolver } from "@/lib/skill-match";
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
  const resolveSkill = skillResolver(input.path.gaps.map((g) => g.name), input.haveSkills);
  const under16 = input.ageBand === "under-16";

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
    const successIndicators = (rawPhase.successIndicators ?? [])
      .map(clean)
      .filter((t) => {
        const ok = t.length >= 5 && !flagged(t) && !(under16 && ADULT_ROUTE.test(t));
        if (!ok) removed++;
        return ok;
      })
      .slice(0, 3)
      .map((t) => t.slice(0, 200));
    phases.push({ phase: phaseId, goal: goal.slice(0, 300), milestone: milestone.slice(0, 300), successIndicators, weeks });
  }

  let intro = clean(raw.intro).slice(0, 600);
  if (intro.length < 10 || flagged(intro)) {
    removed++;
    intro = `A 90-day plan towards ${input.path.title.toLowerCase()}, built around the skills you have and the ones to build.`;
  }
  const parsed = roadmapSchema.safeParse({ intro, phases });
  return parsed.success ? { roadmap: parsed.data, removedClaims: removed } : null;
}
