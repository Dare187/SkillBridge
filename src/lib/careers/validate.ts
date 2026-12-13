import { isMinor } from "@/lib/about/schema";
import { figureGuard } from "@/lib/ai/figures";
import { personFigures } from "@/lib/insights/validate";
import { skillId } from "@/lib/skills/schema";
import { ADULT_ROUTE, cleanText, flaggedText, OVERCLAIM } from "@/lib/guards";
import { careersSchema, difficultyLevels, type Careers, type CareersInput, type Difficulty, type ModelCareers, type Readiness } from "./schema";
import { computeSuitability } from "./suitability";

const clean = cleanText;
/** Doom or guarantee claims about the future of work are unsupported, so they are removed. */
const flagged = (t: string) => flaggedText(t) || OVERCLAIM.test(t);

const baseDifficulty: Record<Readiness, Difficulty> = { "strong-start": "low", "some-groundwork": "moderate", "bigger-step": "high" };
/** The harder of what the evidence says and what the AI says (for example, a role that needs a formal qualification). */
const harder = (a: Difficulty, b: Difficulty) => (difficultyLevels.indexOf(a) >= difficultyLevels.indexOf(b) ? a : b);

/** How ready someone is, from how many evidence-backed skills match and how many essential gaps remain. */
export function readinessFor(matched: number, essentialGaps: number): Readiness {
  if (matched >= 2 && essentialGaps <= 1) return "strong-start";
  if (matched >= 1 && essentialGaps <= 2) return "some-groundwork";
  return "bigger-step";
}

function difficultyReasonFor(level: Difficulty, readiness: Readiness): string {
  if (level === "low") return "You already have several of the skills this needs, so it builds directly on what you do.";
  if (level === "moderate") return readiness === "strong-start" ? "Your skills fit, but this work usually needs some extra training or qualifications." : "You have a base to build on, with a few essential skills still to learn.";
  return "This needs several essential skills you haven't shown yet, and may need formal training or industry experience.";
}

export type ValidatedCareers = { careers: Careers; removedClaims: number };

/**
 * Check career paths against the person's real skills. Matched skills must exist; a path needs at
 * least one skill that was shown or self-reported (not only AI-inferred); a "gap" can't be a skill
 * they already have; statements judging ability from preferences, pay figures and engagement
 * numbers are removed; under-16s only get routes open to them. Readiness is computed here, not by the AI.
 * `own` is the person's own words (everything they shared); figures in AI text must appear there or in `input`.
 */
export function validateCareers(raw: ModelCareers, input: CareersInput, own: string[] = []): ValidatedCareers | null {
  let removed = 0;
  // Text about the person may only use figures they gave us; sentences with any other figure are dropped.
  const under16 = input.ageBand === "under-16";
  // Career information (duties, routes, future of the work) is forward-looking "plan" text: targets are fine,
  // but any claim in it about the person must be grounded too.
  const figures = figureGuard(
    personFigures(input, ...(input.education ?? []).flatMap((e) => [e.title, e.organisation, e.period, e.description]), ...input.directions, ...own),
    (t) => flagged(t) || (under16 && ADULT_ROUTE.test(t)),
  );
  const fromInput = figures.about;
  const plan = figures.plan;
  const skills = new Map(input.skills.map((s) => [s.id, s]));
  const haveByName = new Set(input.skills.map((s) => skillId(s.name)));
  const interests = new Set(input.interests.areas);
  const minor = isMinor(input.ageBand);

  const paths: Careers["paths"] = [];
  const seen = new Set<string>();
  for (const p of raw.paths) {
    const title = clean(p.title);
    const id = skillId(title);
    const texts = {
      summary: plan(clean(p.summary)),
      whyFit: fromInput(clean(p.whyFit)),
      styleFit: fromInput(clean(p.styleFit)) || "Think about how this fits the way you said you like to work.",
    };
    if (
      !id ||
      seen.has(id) ||
      title.length < 3 ||
      flagged(title) ||
      !figures.ok(title, "plan") ||
      texts.summary.length < 10 ||
      texts.styleFit.length < 10 ||
      Object.values(texts).some(flagged)
    ) {
      removed++;
      continue;
    }

    const matchedSkills: Careers["paths"][number]["matchedSkills"] = [];
    const used = new Set<string>();
    for (const m of p.matchedSkills) {
      const how = fromInput(clean(m.how)) || "Used directly in this work.";
      if (!skills.has(m.skillId) || used.has(m.skillId) || flagged(how)) {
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
    // Nothing grounded left of why it fits: say which of their skills it builds on instead.
    if (texts.whyFit.length < 10) texts.whyFit = `This builds on your skills: ${grounded.map((m) => skills.get(m.skillId)!.name).join(", ")}.`;

    const gaps: Careers["paths"][number]["gaps"] = [];
    const gapNames = new Set<string>();
    for (const g of p.gaps) {
      const name = clean(g.name);
      const why = plan(clean(g.why));
      const howToBuild = plan(clean(g.howToBuild));
      const key = skillId(name);
      // A gap must be something they don't already have.
      if (!key || haveByName.has(key) || gapNames.has(key) || !figures.ok(name, "plan") || why.length < 10 || howToBuild.length < 10 || [name, why, howToBuild].some(flagged)) {
        removed++;
        continue;
      }
      gapNames.add(key);
      gaps.push({ name: name.slice(0, 60), importance: g.importance, type: g.type, why: why.slice(0, 300), howToBuild: howToBuild.slice(0, 300) });
      if (gaps.length === 5) break;
    }

    const entryRoutes = p.entryRoutes
      .map((r) => plan(clean(r)))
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

    const list = (items: string[], max: number, len: number) => {
      const kept = items.map((t) => plan(clean(t))).filter((t) => t.length >= 2 && !flagged(t) && !(under16 && ADULT_ROUTE.test(t)));
      removed += items.length - kept.length;
      return kept.slice(0, max).map((t) => t.slice(0, len));
    };
    const one = (t: string, len: number, mode: "about" | "plan" = "plan") => {
      const c = figures[mode](clean(t));
      if (c && (flagged(c) || (under16 && ADULT_ROUTE.test(c)))) {
        removed++;
        return "";
      }
      return c.slice(0, len);
    };
    const readiness = readinessFor(grounded.length, gaps.filter((g) => g.importance === "essential").length);
    const level = harder(baseDifficulty[readiness], p.difficulty);
    const reason = one(p.difficultyReason, 400);
    const future = {
      lasting: list(p.future.lasting, 4, 200),
      automation: list(p.future.automation, 4, 200),
      emerging: list(p.future.emerging, 4, 200),
      futureProofing: one(p.future.futureProofing, 500),
    };
    const suitability = computeSuitability({
      matched: grounded.map((m) => ({ type: skills.get(m.skillId)!.type as "demonstrated" | "self-reported", application: skills.get(m.skillId)!.application })),
      essentialGaps: gaps.filter((g) => g.importance === "essential").length,
      inInterests: interests.has(p.area),
      hasInterests: interests.size > 0,
      ai: {
        personality: p.fit.personality,
        personalityReason: one(p.fit.personalityReason, 240, "about"),
        education: p.fit.education,
        educationReason: one(p.fit.educationReason, 240, "about"),
        opportunity: p.fit.opportunity,
        opportunityReason: one(p.fit.opportunityReason, 240, "about"),
      },
    });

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
      readiness,
      matchesInterest: interests.has(p.area),
      responsibilities: list(p.responsibilities, 5, 200),
      industries: list(p.industries, 5, 120),
      difficulty: { level, reason: reason && level === p.difficulty ? reason : difficultyReasonFor(level, readiness) },
      opportunities: {
        jobTitles: list(p.opportunities.jobTitles, 5, 80),
        progression: one(p.opportunities.progression, 400),
        independentWork: one(p.opportunities.independentWork, 400),
      },
      suitability,
      future: future.lasting.length || future.emerging.length ? future : null,
    });
    if (paths.length === 3) break;
  }

  let intro = fromInput(clean(raw.intro)).slice(0, 600);
  if (intro.length < 10 || flagged(intro)) {
    removed++;
    intro = "Here are career paths your skills already point to, with the skills to build next.";
  }
  const parsed = careersSchema.safeParse({ intro, paths });
  return parsed.success ? { careers: parsed.data, removedClaims: removed + figures.removed } : null;
}
