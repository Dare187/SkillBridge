import { figureGuard, SCIENTIFIC_CLAIM } from "@/lib/ai/figures";
import { cleanText as clean, flaggedText } from "@/lib/guards";
import type { InsightsInput } from "@/lib/insights/schema";
import { traitInfo, traitKeys, traitProfileSchema, type ModelTraits, type TraitKey, type TraitProfile } from "./schema";

/** Diagnostic language has no place here: this is a reflection of evidence, not a personality test. */
const DIAGNOSTIC = /\b(diagnos\w*|disorder|clinical|introvert|extrovert|personality type|mbti|adhd|autis\w*|you are (?:a|an) (?:intj|entp|type))\b/i;
/** Work preferences and this profile are reflections, never scientifically validated personality results. */
const flagged = (t: string) => flaggedText(t) || DIAGNOSTIC.test(t) || SCIENTIFIC_CLAIM.test(t);

/**
 * Scores follow the evidence. Only skills the person has shown or told us about count, and:
 * - no evidence: "not yet established" (null), never a low score
 * - only self-reported evidence: at most 3
 * - 4 needs two skills, at least one demonstrated
 * - 5 needs three skills, at least two demonstrated
 */
export function capScore(score: number, skills: InsightsInput["skills"]): number | null {
  if (!skills.length || !(score >= 1)) return null;
  const demonstrated = skills.filter((s) => s.type === "demonstrated").length;
  let max = 5;
  if (demonstrated === 0) max = 3;
  else if (skills.length < 2) max = 3;
  else if (skills.length < 3 || demonstrated < 2) max = 4;
  return Math.max(1, Math.min(Math.round(score), max));
}

export function rankTraits(traits: TraitProfile["traits"]): { dominant: TraitKey[]; secondary: TraitKey[] } {
  const scored = traits.filter((t) => t.score !== null).sort((a, b) => b.score! - a.score! || b.skillIds.length - a.skillIds.length);
  return { dominant: scored.slice(0, 3).map((t) => t.key), secondary: scored.slice(3, 6).filter((t) => t.score! >= 2).map((t) => t.key) };
}

/**
 * `figures` checks figures against the person's own words (from the insights validator). Without it, any
 * figure in the text is treated as unsupported.
 */
export function validateTraits(
  raw: ModelTraits,
  input: InsightsInput,
  figures: Pick<ReturnType<typeof figureGuard>, "about" | "plan"> = figureGuard(new Set()),
): { profile: TraitProfile; removed: number } | null {
  let removed = 0;
  const skills = new Map(input.skills.filter((s) => s.type !== "inferred").map((s) => [s.id, s]));
  const traits: TraitProfile["traits"] = traitKeys.map((key) => {
    const t = raw.traits.find((x) => x.key === key);
    const ids = [...new Set(t?.skillIds ?? [])];
    const known = ids.filter((id) => skills.has(id)).slice(0, 5);
    removed += ids.length - known.length;
    const score = t ? capScore(t.score, known.map((id) => skills.get(id)!)) : null;
    const text = (v: string | undefined, max: number, mode: "about" | "plan" = "about") => {
      const c = figures[mode](clean(v ?? ""));
      if (c && flagged(c)) removed++;
      return c && !flagged(c) ? c.slice(0, max) : "";
    };
    const interpretation = text(t?.interpretation, 300);
    return {
      key,
      score,
      interpretation: score === null ? "Not yet established. There isn't enough evidence yet to say." : interpretation || `${scoreMeaning(score)} in what you've shared.`,
      skillIds: score === null ? [] : known,
      professionalUse: text(t?.professionalUse, 240, "plan") || traitInfo[key].atWork,
      development: text(t?.development, 240, "plan"),
    };
  });
  let personalitySummary = figures.about(clean(raw.personalitySummary));
  if (personalitySummary.length < 20 || flagged(personalitySummary)) {
    removed++;
    personalitySummary = "This picture is built from the skills and experiences you've shared so far. Add more and it will sharpen.";
  }
  const list = (items: string[], mode: "about" | "plan") =>
    items.map((t) => figures[mode](clean(t))).filter((t) => t.length >= 3 && !flagged(t)).slice(0, 4).map((t) => t.slice(0, 160));
  const parsed = traitProfileSchema.safeParse({
    traits,
    ...rankTraits(traits),
    personalitySummary: personalitySummary.slice(0, 600),
    motivations: list(raw.motivations, "about"),
    developmentAreas: list(raw.developmentAreas, "plan"),
  });
  return parsed.success ? { profile: parsed.data, removed } : null;
}

const scoreMeaning = (s: number) => ["", "Very limited evidence", "Emerging", "Moderately shown", "Strongly shown", "Exceptionally strong evidence"][s];
