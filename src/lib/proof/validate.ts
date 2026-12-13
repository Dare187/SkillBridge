import { figureGuard } from "@/lib/ai/figures";
import { ADULT_ROUTE, cleanText as clean, flaggedText as flagged } from "@/lib/guards";
import { planFigures } from "@/lib/roadmap/validate";
import { skillResolver } from "@/lib/skill-match";
import { skillId } from "@/lib/skills/schema";
import { projectsSchema, type ModelProjects, type Project, type Projects, type ProjectsInput } from "./schema";

export type ValidatedProjects = { projects: Projects; removedClaims: number };

/**
 * Check projects before they are shown:
 * - each project uses at least one of the path's gaps or the person's skills (unknown skills are dropped)
 * - clear steps (3 to 6), something to hand in, and evidence to capture
 * - no pay figures, ability judgements or engagement numbers
 * - nothing aimed at jobs or internships for under-16s
 * - requirements such as "make 3 flyers" are fine, but a claim about the person may only use figures they gave us
 * `own` is the person's own words (everything they shared).
 */
export function validateProjects(raw: ModelProjects, input: ProjectsInput, own: string[] = []): ValidatedProjects | null {
  let removed = 0;
  const resolve = skillResolver(input.path.gaps.map((g) => g.name), input.haveSkills);
  const under16 = input.ageBand === "under-16";
  const okText = (t: string) => !flagged(t) && !(under16 && ADULT_ROUTE.test(t));
  const figures = figureGuard(planFigures(input, ...own), (t) => !okText(t));
  const plan = figures.plan;

  const list = (items: string[], min: number, max: number) => {
    const kept = items.map((t) => plan(clean(t))).filter((t) => t.length >= min && okText(t));
    removed += items.length - kept.length;
    return kept.map((t) => t.slice(0, max));
  };

  const projects: Project[] = [];
  const ids = new Set<string>();
  for (const p of raw.projects) {
    const title = clean(p.title);
    const summary = plan(clean(p.summary));
    const showEmployers = plan(clean(p.showEmployers));
    if ([title, summary, showEmployers].some((t) => !okText(t)) || !figures.ok(title, "plan") || title.length < 3 || summary.length < 10 || showEmployers.length < 10) {
      removed++;
      continue;
    }
    const skills: Project["skills"] = [];
    for (const name of p.skills) {
      const s = resolve(name);
      if (!s) removed++;
      else if (!skills.some((k) => k.skill === s.skill)) skills.push(s);
    }
    const steps = list(p.steps, 10, 300).slice(0, 6);
    const deliverables = list(p.deliverables, 3, 200).slice(0, 3);
    const evidence = list(p.evidence, 3, 200).slice(0, 4);
    const id = skillId(title).slice(0, 80) || `project-${projects.length + 1}`;
    if (!skills.length || steps.length < 3 || !deliverables.length || !evidence.length || ids.has(id)) {
      removed++;
      continue;
    }
    ids.add(id);
    projects.push({
      id,
      title: title.slice(0, 100),
      summary: summary.slice(0, 400),
      level: p.level,
      skills: skills.slice(0, 5),
      steps,
      deliverables,
      evidence,
      showEmployers: showEmployers.slice(0, 400),
      hours: Math.round(Math.min(Math.max(p.hours, 1), 30)),
      tools: list(p.tools ?? [], 2, 80).slice(0, 5),
    });
  }
  if (!projects.length) return null;
  if (projects.length > 3) removed += projects.length - 3;
  const ordered = [...projects.filter((p) => p.level === "starter"), ...projects.filter((p) => p.level === "stretch")].slice(0, 3);

  let intro = plan(clean(raw.intro)).slice(0, 600);
  if (intro.length < 10 || flagged(intro)) {
    removed++;
    intro = `Practical projects towards ${input.path.title.toLowerCase()} that give you real work to show.`;
  }
  const parsed = projectsSchema.safeParse({ intro, projects: ordered });
  return parsed.success ? { projects: parsed.data, removedClaims: removed + figures.removed } : null;
}
