import { difficultyInfo, readinessInfo, type CareerPath } from "./schema";
import { suitabilityParts } from "./suitability";

/**
 * Pure helpers that turn saved career paths into the simple view: ranking, a plain fit label and
 * explanation, and the rows of the comparison table. Nothing here changes a score or adds a claim.
 */

/** At most three paths, best indicative fit first. Paths without a score keep their original order, last. */
export function topPaths(paths: CareerPath[], n = 3): CareerPath[] {
  return paths
    .map((p, i) => ({ p, i }))
    .sort((a, b) => (b.p.suitability?.total ?? -1) - (a.p.suitability?.total ?? -1) || a.i - b.i)
    .slice(0, n)
    .map(({ p }) => p);
}

export type FitLabel = { label: "Strong fit" | "Good fit" | "Possible fit"; tone: "sage" | "gold" | "neutral" };

export function fitLabel(total: number | null | undefined): FitLabel | null {
  if (total === null || total === undefined) return null;
  if (total >= 80) return { label: "Strong fit", tone: "sage" };
  if (total >= 60) return { label: "Good fit", tone: "gold" };
  return { label: "Possible fit", tone: "neutral" };
}

export const FIT_NOTE = "An indicative estimate from your skills, experience and interests. Not a promise of a job.";

/** One sentence naming what the score rests on most, e.g. "Strongest on your skills and your interests." */
export function fitExplanation(path: CareerPath): string | null {
  const parts = path.suitability?.parts.filter((p) => !p.insufficient) ?? [];
  if (!parts.length) return null;
  const plain: Record<string, string> = {
    personality: "how you like to work",
    skills: "skills you already have",
    experience: "what you've actually done",
    interests: "your interests",
    education: "your learning so far",
    opportunity: "demand for this work",
  };
  const order = new Map(suitabilityParts.map((p, i) => [p.key, i]));
  const best = [...parts].sort((a, b) => b.score - a.score || order.get(a.key)! - order.get(b.key)!).slice(0, 2);
  const names = best.map((p) => plain[p.key]);
  return `Strongest on ${names.join(" and ")}.`;
}

/** First sentence, cut at a word boundary if it is still long. */
export function firstSentence(text: string, max = 180): string {
  const first = text.trim().split(/(?<=[.!?])\s+/)[0] ?? "";
  if (first.length <= max) return first;
  const cut = first.slice(0, max);
  return `${cut.slice(0, cut.lastIndexOf(" ")).replace(/[,;:]$/, "")}…`;
}

type SkillLookup = (id: string) => { name: string } | undefined;

/** Skills the path uses that are in the person's profile, by name. */
export function haveSkills(path: CareerPath, skill: SkillLookup): string[] {
  return path.matchedSkills.map((m) => skill(m.skillId)?.name).filter((n): n is string => !!n);
}

/** Skills to build: the ones needed to start first, then the helpful ones. */
export function buildSkills(path: CareerPath): Array<{ name: string; essential: boolean }> {
  return [...path.gaps]
    .sort((a, b) => Number(b.importance === "essential") - Number(a.importance === "essential"))
    .map((g) => ({ name: g.name, essential: g.importance === "essential" }));
}

export type CompareRow = { label: string; values: string[] };

/** The side-by-side comparison: the same few facts for each path, in plain words. */
export function compareRows(paths: CareerPath[], skill: SkillLookup): CompareRow[] {
  return [
    { label: "Indicative fit", values: paths.map((p) => (p.suitability ? `${p.suitability.total}/100 · ${fitLabel(p.suitability.total)!.label}` : "Not scored")) },
    { label: "Skills you have", values: paths.map((p) => haveSkills(p, skill).join(", ") || "None yet") },
    {
      label: "Skills to build",
      values: paths.map((p) => {
        const needed = p.gaps.filter((g) => g.importance === "essential").length;
        if (!p.gaps.length) return "No big gaps";
        return `${p.gaps.length} to build, ${needed ? `${needed} needed to start` : "none needed to start"}`;
      }),
    },
    { label: "Where you are now", values: paths.map((p) => readinessInfo[p.readiness].label) },
    { label: "How hard to move into", values: paths.map((p) => (p.difficulty ? difficultyInfo[p.difficulty.level].label : "Not assessed")) },
    { label: "In your interests", values: paths.map((p) => (p.matchesInterest ? "Yes" : "No")) },
    { label: "A first step", values: paths.map((p) => firstSentence(p.entryRoutes[0] ?? "", 120)) },
  ];
}
