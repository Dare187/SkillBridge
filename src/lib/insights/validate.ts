import { figureGuard, knownFigures, SCIENTIFIC_CLAIM } from "@/lib/ai/figures";
import { validateTraits } from "@/lib/traits/validate";
import { directionId, insightsSchema, type Insights, type InsightsInput, type ModelInsights, type StyleKey } from "./schema";

/**
 * Statements that turn a preference into a judgement of ability ("not suited to", "can't",
 * "struggle with"). Preferences may shape which environments someone enjoys; they must never
 * say what someone is able to do, so any statement like this is dropped.
 */
const CAPABILITY_JUDGEMENT =
  /\b(not suited|unsuited|ill[- ]suited|not cut out|can(?:no|')t (?:do|handle|work|cope|manage|succeed)|cannot (?:do|handle|work|cope|manage|succeed)|unable to|incapable|not capable|lacks? the ability|struggle (?:with|to)|would struggle|wouldn't be good|won't be good|not good at|bad at|poor fit for someone like you|should avoid)\b/i;

/** Engagement numbers are never evidence of competence. */
const ENGAGEMENT = /\b(followers|subscribers|likes|view counts?|(?:number of|\d+) (?:views|stars|likes)|github stars|engagement|went viral)\b/i;

const clean = (text: string) => text.replace(/\s+/g, " ").trim();
const flagged = (text: string) => CAPABILITY_JUDGEMENT.test(text) || ENGAGEMENT.test(text) || SCIENTIFIC_CLAIM.test(text);

/**
 * The figures the person gave us, from their own words only: skill names and explanations (already checked
 * against their sources, or written by them when they edited a skill) and their interest notes. Preference
 * scores and the age band are not included, so "you scored 4.5" or "at 24" can't be presented as facts.
 */
export function personFigures(input: Pick<InsightsInput, "skills" | "interests">, ...extra: string[]): Set<string> {
  return knownFigures(...input.skills.flatMap((s) => [s.name, s.explanation]), input.interests.notes, ...extra);
}

export type ValidatedInsights = { insights: Insights; removedClaims: number };

/**
 * Check the model's combined analysis against the person's actual skills and preferences.
 * Anything that cites an unknown skill, rests only on AI-inferred skills, or judges ability
 * from preferences is removed. Returns null when nothing usable is left.
 * `own` is the person's own words (everything they shared); figures in AI text must appear there or in `input`.
 */
export function validateInsights(raw: ModelInsights, input: InsightsInput, own: string[] = []): ValidatedInsights | null {
  let removed = 0;
  // Figures may only come from what the person gave us; sentences with any other figure are dropped.
  const figures = figureGuard(personFigures(input, ...own), flagged);
  const fromInput = figures.about;
  const skills = new Map(input.skills.map((s) => [s.id, s]));
  const knownSkills = (ids: string[]) => {
    const unique = [...new Set(ids)];
    const kept = unique.filter((id) => skills.has(id));
    removed += unique.length - kept.length;
    return kept.slice(0, 6);
  };
  const skillNames = (ids: string[]) => ids.map((id) => skills.get(id)!.name).join(", ");
  const usedStyle = new Set<StyleKey>(["setting", ...input.preferences.dimensions.map((d) => d.key)]);
  const interests = new Set(input.interests.areas);

  const strengths: Insights["strengths"] = [];
  for (const s of raw.strengths) {
    const skillIds = knownSkills(s.skillIds);
    const title = clean(s.title);
    let explanation = fromInput(clean(s.explanation));
    // Nothing grounded left to say: describe it by the skills that back it instead.
    if (explanation.length < 10 && skillIds.length) explanation = `Backed by your skills: ${skillNames(skillIds)}.`;
    if (!skillIds.length || flagged(title) || flagged(explanation) || title.length < 3 || !figures.ok(title)) {
      removed++;
      continue;
    }
    strengths.push({ title: title.slice(0, 80), explanation: explanation.slice(0, 400), skillIds });
    if (strengths.length === 4) break;
  }

  const workStyle: Insights["workStyle"] = [];
  const seenStyle = new Set<StyleKey>();
  for (const w of raw.workStyle) {
    const insight = fromInput(clean(w.insight));
    if (seenStyle.has(w.key) || !usedStyle.has(w.key) || flagged(insight) || insight.length < 10) {
      removed++;
      continue;
    }
    seenStyle.add(w.key);
    workStyle.push({ key: w.key, insight: insight.slice(0, 300) });
  }

  const directions: Insights["directions"] = [];
  const seenDirections = new Set<string>();
  for (const d of raw.directions) {
    const skillIds = knownSkills(d.skillIds);
    const name = clean(d.name);
    const id = directionId(name);
    const texts = [
      name,
      fromInput(clean(d.why)) || `Builds on your skills: ${skillNames(skillIds)}.`,
      fromInput(clean(d.styleFit)) || "Think about how this fits the way you said you like to work.",
      figures.plan(clean(d.stageNote)) || "Start small, alongside what you already do, and build from there.",
    ];
    // Capability must rest on skills the person has shown or reported, not only on AI guesses.
    const grounded = skillIds.some((sid) => skills.get(sid)!.type !== "inferred");
    if (!id || seenDirections.has(id) || !grounded || texts.some(flagged) || texts.some((t) => t.length < 3) || !figures.ok(name)) {
      removed++;
      continue;
    }
    seenDirections.add(id);
    directions.push({
      id,
      name: name.slice(0, 80),
      area: d.area,
      why: texts[1].slice(0, 500),
      skillIds,
      styleFit: texts[2].slice(0, 400),
      styleKeys: [...new Set(d.styleKeys)].filter((k) => usedStyle.has(k)),
      stageNote: texts[3].slice(0, 300),
      matchesInterest: interests.has(d.area),
    });
    if (directions.length === 4) break;
  }

  let summary = fromInput(clean(raw.summary)).slice(0, 700);
  if (flagged(summary) || summary.length < 20) {
    removed++;
    summary = "Here is how your skills and the way you like to work fit together, with some directions worth exploring.";
  }

  const traits = raw.traitProfile ? validateTraits(raw.traitProfile, input, figures) : null;
  removed += (traits?.removed ?? 0) + figures.removed;

  const parsed = insightsSchema.safeParse({ summary, strengths, workStyle, directions, traitProfile: traits?.profile ?? null });
  return parsed.success ? { insights: parsed.data, removedClaims: removed } : null;
}
