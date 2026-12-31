import { figureGuard, knownFigures } from "@/lib/ai/figures";
import { ADULT_ROUTE, cleanText as clean, flaggedText, OVERCLAIM } from "@/lib/guards";

const flagged = (t: string) => flaggedText(t) || OVERCLAIM.test(t);
import { skillResolver } from "@/lib/skill-match";
import { phaseIds, phaseInfo, roadmapSchema, type ModelRoadmap, type Roadmap, type RoadmapInput } from "./schema";

export type ValidatedRoadmap = { roadmap: Roadmap; removedClaims: number };

/** What the person gave us that a plan may repeat: their skills, why the path fits them (already checked) and their weekly hours. */
export function planFigures(input: { path: RoadmapInput["path"]; haveSkills: string[]; practiseSkills?: string[] }, ...extra: string[]): Set<string> {
  return knownFigures(input.path.whyFit, ...input.path.matchedSkills.map((m) => m.how), ...input.haveSkills, ...(input.practiseSkills ?? []), ...extra);
}

/** Used when a phase goal or milestone had nothing grounded left. */
const phaseFallback: Record<(typeof phaseIds)[number], { goal: string; milestone: string }> = {
  learn: { goal: "Learn the basics of the skills this path needs.", milestone: "You can explain the basics and have notes or a first practice piece to show." },
  build: { goal: "Build something real that uses these skills.", milestone: "A finished piece of work you can show someone." },
  ready: { goal: "Get ready to show your work and take the next step.", milestone: "Your work is gathered in one place and you know your next step." },
};

/**
 * Check a roadmap before it is shown:
 * - exactly three phases in order (learn, build, ready), each with its own four weeks
 * - every task is tied to one of the path's gaps or one of the person's matched skills
 * - each week fits the hours the person said they have (extra tasks are dropped)
 * - no pay figures, ability judgements or engagement numbers
 * - under-16s get no job or internship applications
 * - targets and durations are fine, but a claim about the person ("you've already sold 200…") may only use
 *   figures they gave us; unsupported sentences are dropped
 * `own` is the person's own words (everything they shared).
 */
export function validateRoadmap(raw: ModelRoadmap, input: RoadmapInput, own: string[] = []): ValidatedRoadmap | null {
  let removed = 0;
  const resolveSkill = skillResolver(input.path.gaps.map((g) => g.name), input.haveSkills);
  const under16 = input.ageBand === "under-16";
  const figures = figureGuard(planFigures(input, `${input.hoursPerWeek} hours`, ...own), (t) => flagged(t) || (under16 && ADULT_ROUTE.test(t)));
  const plan = figures.plan;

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
        const title = plan(clean(t.title));
        const detail = plan(clean(t.detail));
        const output = plan(clean(t.output));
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
      weeks.push({ week, focus: plan(clean(w.focus)).slice(0, 120) || `Week ${week}`, tasks });
    }
    const goal = plan(clean(rawPhase.goal)) || phaseFallback[phaseId].goal;
    const milestone = plan(clean(rawPhase.milestone)) || phaseFallback[phaseId].milestone;
    if (weeks.length < 2 || goal.length < 10 || milestone.length < 10 || flagged(goal) || flagged(milestone)) return null;
    const successIndicators = (rawPhase.successIndicators ?? [])
      .map((t) => plan(clean(t)))
      .filter((t) => {
        const ok = t.length >= 5 && !flagged(t) && !(under16 && ADULT_ROUTE.test(t));
        if (!ok) removed++;
        return ok;
      })
      .slice(0, 3)
      .map((t) => t.slice(0, 200));
    phases.push({ phase: phaseId, goal: goal.slice(0, 300), milestone: milestone.slice(0, 300), successIndicators, weeks });
  }

  let intro = plan(clean(raw.intro)).slice(0, 600);
  if (intro.length < 10 || flagged(intro)) {
    removed++;
    intro = `A 90-day plan towards ${input.path.title.toLowerCase()}, built around the skills you have and the ones to build.`;
  }
  const parsed = roadmapSchema.safeParse({ intro, phases });
  return parsed.success ? { roadmap: parsed.data, removedClaims: removed + figures.removed } : null;
}
