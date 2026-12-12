import { isMinor } from "@/lib/about/schema";
import { skillId } from "@/lib/skills/schema";
import { careersSchema, type Careers, type CareersInput, type ModelCareers, type Readiness } from "./schema";

const CAPABILITY_JUDGEMENT =
  /\b(not suited|unsuited|ill[- ]suited|not cut out|can(?:no|')t (?:do|handle|work|cope|manage|succeed)|cannot (?:do|handle|work|cope|manage|succeed)|unable to|incapable|not capable|lacks? the ability|would struggle|struggle (?:with|to)|wouldn't be good|not good at|bad at|should avoid)\b/i;
const ENGAGEMENT = /\b(followers|subscribers|likes|view counts?|github stars|engagement|went viral)\b/i;
/** Specific pay figures would be guesses, so they are not shown. */
const MONEY = /(₦|\bNGN\b|\$\d|£\d|€\d|\bnaira\b|\bsalar(?:y|ies) (?:of|range)\b|\bearn(?:s|ing)? (?:up to|around|about)\b)/i;
/** Routes that aren't open to under-16s. */
const ADULT_ROUTE = /\b(full[- ]time|apply for (?:a |an )?(?:job|role|position)|internships?|graduate (?:scheme|programme)|entry[- ]level (?:job|role)s?)\b/i;

const clean = (t: string) => t.replace(/\s+/g, " ").trim();
const flagged = (t: string) => CAPABILITY_JUDGEMENT.test(t) || ENGAGEMENT.test(t) || MONEY.test(t);

/** How ready someone is, from how many evidence-backed skills match and how many essential gaps remain. */
export function readinessFor(matched: number, essentialGaps: number): Readiness {
  if (matched >= 2 && essentialGaps <= 1) return "strong-start";
  if (matched >= 1 && essentialGaps <= 2) return "some-groundwork";
  return "bigger-step";
}

export type ValidatedCareers = { careers: Careers; removedClaims: number };

/**
 * Check career paths against the person's real skills. Matched skills must exist; a path needs at
 * least one skill that was shown or self-reported (not only AI-inferred); a "gap" can't be a skill
 * they already have; statements judging ability from preferences, pay figures and engagement
 * numbers are removed; under-16s only get routes open to them. Readiness is computed here, not by the AI.
 */
export function validateCareers(raw: ModelCareers, input: CareersInput): ValidatedCareers | null {
  let removed = 0;
  const skills = new Map(input.skills.map((s) => [s.id, s]));
  const haveByName = new Set(input.skills.map((s) => skillId(s.name)));
  const interests = new Set(input.interests.areas);
  const under16 = input.ageBand === "under-16";
  const minor = isMinor(input.ageBand);

  const paths: Careers["paths"] = [];
  const seen = new Set<string>();
  for (const p of raw.paths) {
    const title = clean(p.title);
    const id = skillId(title);
    const texts = { summary: clean(p.summary), whyFit: clean(p.whyFit), styleFit: clean(p.styleFit) };
    if (!id || seen.has(id) || title.length < 3 || flagged(title) || Object.values(texts).some((t) => t.length < 10 || flagged(t))) {
      removed++;
      continue;
    }

    const matchedSkills: Careers["paths"][number]["matchedSkills"] = [];
    const used = new Set<string>();
    for (const m of p.matchedSkills) {
      const how = clean(m.how);
      if (!skills.has(m.skillId) || used.has(m.skillId) || how.length < 5 || flagged(how)) {
        removed++;
        continue;
      }
      used.add(m.skillId);
      matchedSkills.push({ skillId: m.skillId, how: how.slice(0, 240) });
    }
    const grounded = matchedSkills.filter((m) => skills.get(m.skillId)!.type !== "inferred");
    if (!grounded.length) {
      removed++;
      continue;
    }

    const gaps: Careers["paths"][number]["gaps"] = [];
    const gapNames = new Set<string>();
    for (const g of p.gaps) {
      const name = clean(g.name);
      const why = clean(g.why);
      const howToBuild = clean(g.howToBuild);
      const key = skillId(name);
      // A gap must be something they don't already have.
      if (!key || haveByName.has(key) || gapNames.has(key) || why.length < 10 || howToBuild.length < 10 || [name, why, howToBuild].some(flagged)) {
        removed++;
        continue;
      }
      gapNames.add(key);
      gaps.push({ name: name.slice(0, 60), importance: g.importance, why: why.slice(0, 300), howToBuild: howToBuild.slice(0, 300) });
      if (gaps.length === 5) break;
    }

    const entryRoutes = p.entryRoutes
      .map(clean)
      .filter((r) => {
        const ok = r.length >= 5 && !flagged(r) && !(under16 && ADULT_ROUTE.test(r));
        if (!ok) removed++;
        return ok;
      })
      .map((r) => r.slice(0, 200))
      .slice(0, 4);
    if (!entryRoutes.length) {
      entryRoutes.push(
        under16
          ? "Explore this through school subjects, clubs and small projects at home."
          : minor
            ? "Start with a short free course, a club or volunteering in this area."
            : "Start with a small project or short free course, then look for entry-level openings.",
      );
    }

    seen.add(id);
    paths.push({
      id,
      title: title.slice(0, 80),
      area: p.area,
      summary: texts.summary.slice(0, 400),
      whyFit: texts.whyFit.slice(0, 500),
      styleFit: texts.styleFit.slice(0, 400),
      matchedSkills: matchedSkills.slice(0, 6),
      gaps,
      entryRoutes,
      readiness: readinessFor(grounded.length, gaps.filter((g) => g.importance === "essential").length),
      matchesInterest: interests.has(p.area),
    });
    if (paths.length === 3) break;
  }

  let intro = clean(raw.intro).slice(0, 600);
  if (intro.length < 10 || flagged(intro)) {
    removed++;
    intro = "Here are career paths your skills already point to, with the skills to build next.";
  }
  const parsed = careersSchema.safeParse({ intro, paths });
  return parsed.success ? { careers: parsed.data, removedClaims: removed } : null;
}
