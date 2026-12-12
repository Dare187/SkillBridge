import type { InsightsInput } from "@/lib/insights/schema";
import { traitInfo, traitKeys, type ModelTraits, type TraitKey } from "./schema";

/** Demo mode: traits read from skill categories and names. Scores are then capped by `validateTraits`. */
const sources: Record<TraitKey, { categories: string[]; names?: RegExp }> = {
  analytical: { categories: ["Analytical and cognitive"] },
  creativity: { categories: ["Creative"] },
  communication: { categories: ["Communication and interpersonal"] },
  leadership: { categories: ["Leadership and management"] },
  organisation: { categories: ["Operational and organisational"], names: /record|inventory|stock|organis/i },
  adaptability: { categories: [], names: /customer|event|community|volunteer/i },
  curiosity: { categories: ["Technical", "Digital and technology"], names: /research|teach|learn/i },
  independence: { categories: ["Commercial and entrepreneurial"], names: /business|freelanc|sell|sales/i },
  collaboration: { categories: [], names: /team|community|volunteer|event|customer/i },
  problemSolving: { categories: ["Technical"], names: /troubleshoot|repair|fix|problem/i },
};

export function buildDemoTraits(input: InsightsInput): ModelTraits {
  const shown = input.skills.filter((s) => s.type !== "inferred");
  const traits = traitKeys.map((key) => {
    const { categories, names } = sources[key];
    const skills = shown.filter((s) => categories.includes(s.category) || (names?.test(s.name) ?? false)).slice(0, 5);
    const d = skills.filter((s) => s.type === "demonstrated").length;
    const score = skills.length ? 1 + d + (skills.length - d) * 0.5 : 0;
    const label = traitInfo[key].label.toLowerCase();
    return {
      key,
      score,
      interpretation: skills.length
        ? `Your ${skills.slice(0, 2).map((s) => s.name.toLowerCase()).join(" and ")} point to ${label}.`
        : "",
      skillIds: skills.map((s) => s.id),
      professionalUse: traitInfo[key].atWork,
      development: skills.length
        ? `Take on one task that stretches your ${label} and keep a record of what you did.`
        : `Try a small activity that uses ${label} so there's something to show.`,
    };
  });
  return {
    traits,
    personalitySummary:
      "This demo profile is built from simple rules that look at the skills you've shown or told us about. It's a starting picture, not a personality test. The full AI version reads your stories in more detail.",
    motivations: [],
    developmentAreas: traits.filter((t) => !t.skillIds.length).slice(0, 3).map((t) => `Show more ${traitInfo[t.key].label.toLowerCase()}`),
  };
}
