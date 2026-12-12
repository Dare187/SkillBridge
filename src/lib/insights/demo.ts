import { buildDemoTraits } from "@/lib/traits/demo";
import type { AgeBand } from "@/lib/about/schema";
import type { careerInterestAreas } from "@/lib/experience/sections";
import { dimensions, type DimensionKey } from "@/lib/preferences/questions";
import type { InsightsInput, ModelInsights, StyleKey } from "./schema";

/**
 * Demo mode (no AI key): a rule-based combined profile. Always labelled as a demo in the UI and
 * checked by the same validation as AI output. Directions come only from skill categories;
 * preferences only add notes about the kind of role someone may enjoy.
 */

type Area = (typeof careerInterestAreas)[number];

/** Directions each skill category can lead to, and the working styles each direction tends to suit. */
const directionsByCategory: Record<string, Array<{ name: string; area: Area; styles: DimensionKey[] }>> = {
  "Commercial and entrepreneurial": [
    { name: "Sales and business development", area: "Sales and business development", styles: ["collaboration", "flexibility"] },
    { name: "Running a small business", area: "Entrepreneurship", styles: ["independence", "flexibility"] },
  ],
  Technical: [
    { name: "Software and web development", area: "Technology and software", styles: ["analytical", "creativity"] },
    { name: "IT support", area: "Trades and hands-on technical work", styles: ["analytical", "structure"] },
  ],
  "Digital and technology": [
    { name: "Digital marketing", area: "Marketing and communications", styles: ["creativity", "flexibility"] },
    { name: "Digital operations and online sales", area: "Sales and business development", styles: ["independence", "flexibility"] },
  ],
  Creative: [
    { name: "Content creation and digital media", area: "Design and creative media", styles: ["creativity", "independence"] },
    { name: "Digital marketing", area: "Marketing and communications", styles: ["creativity", "flexibility"] },
  ],
  "Communication and interpersonal": [
    { name: "Teaching and training", area: "Education and training", styles: ["collaboration", "structure"] },
    { name: "Customer support", area: "Customer support and operations", styles: ["collaboration", "structure"] },
    { name: "Community and social programmes", area: "Community and social impact", styles: ["collaboration", "flexibility"] },
    { name: "Communications and PR", area: "Marketing and communications", styles: ["collaboration", "creativity"] },
  ],
  "Operational and organisational": [
    { name: "Operations and administration", area: "Customer support and operations", styles: ["structure", "analytical"] },
    { name: "Events and project coordination", area: "Customer support and operations", styles: ["structure", "flexibility"] },
  ],
  "Analytical and cognitive": [
    { name: "Data and research", area: "Data and analysis", styles: ["analytical", "independence"] },
    { name: "Bookkeeping and finance support", area: "Finance and accounting", styles: ["analytical", "structure"] },
  ],
  "Leadership and management": [{ name: "Team and programme coordination", area: "Community and social impact", styles: ["collaboration", "structure"] }],
};

const themeTitles: Record<string, string> = {
  "Commercial and entrepreneurial": "Selling and running things",
  Technical: "Building and fixing things",
  "Digital and technology": "Working online",
  Creative: "Creating content",
  "Communication and interpersonal": "Working with people",
  "Operational and organisational": "Organising and planning",
  "Analytical and cognitive": "Making sense of information",
  "Leadership and management": "Taking the lead",
};

const settingNotes: Record<string, string> = {
  office: "You picture yourself in a shared workplace, so teams that work side by side may suit you.",
  remote: "You picture yourself working remotely, and many roles in these directions can be done online.",
  field: "You like being out and about, so roles on site, travelling or with clients may appeal.",
  mixed: "You like a mix of settings, so hybrid or varied roles may suit you.",
};

export function stageNote(ageBand: AgeBand | null): string {
  switch (ageBand) {
    case "under-16":
      return "For now, explore this through school subjects, clubs, a family business or volunteering.";
    case "16-17":
      return "You can start with clubs, short free courses, volunteering or supervised part-time work.";
    case "18-24":
      return "Good first routes are internships, apprenticeships, entry-level roles or small freelance jobs.";
    case "25-34":
    case "35-plus":
      return "Your existing experience transfers here, so look for roles that value it, including as a career change.";
    default:
      return "Start small: one practical project or short course will show you whether you enjoy it.";
  }
}

export function buildDemoInsights(input: InsightsInput): ModelInsights {
  // Group skills by category, strongest evidence first; inferred skills never lead a theme.
  const weight = (s: InsightsInput["skills"][number]) =>
    (s.type === "demonstrated" ? 3 : s.type === "self-reported" ? 2 : 0) + (s.confirmed ? 1 : 0);
  const byCategory = new Map<string, InsightsInput["skills"]>();
  for (const s of input.skills) byCategory.set(s.category, [...(byCategory.get(s.category) ?? []), s]);
  const ranked = [...byCategory.entries()]
    .map(([category, skills]) => ({ category, skills, score: skills.reduce((n, s) => n + weight(s), 0) }))
    .filter((c) => c.skills.some((s) => s.type !== "inferred"))
    .sort((a, b) => b.score - a.score);

  // Strong and moderate preferences, strongest first. Several can be strong at once.
  const leading = input.preferences.dimensions
    .filter((d) => d.level === "strong" || d.level === "moderate")
    .sort((a, b) => b.average - a.average);
  const leadingKeys = new Set<DimensionKey>(leading.map((d) => d.key));

  const strengths = ranked.slice(0, 3).map((c) => ({
    title: themeTitles[c.category] ?? c.category,
    explanation: `You have ${c.skills.length} skill${c.skills.length === 1 ? "" : "s"} in this area, including ${c.skills
      .slice(0, 2)
      .map((s) => s.name.toLowerCase())
      .join(" and ")}.`,
    skillIds: c.skills.map((s) => s.id),
  }));

  const workStyle = [
    ...leading.map((d) => ({ key: d.key as StyleKey, insight: `You may enjoy ${dimensions[d.key].suggests}.` })),
    { key: "setting" as StyleKey, insight: settingNotes[input.preferences.setting.key] },
  ];

  const interests = new Set(input.interests.areas);
  const candidates = ranked.flatMap((c) =>
    (directionsByCategory[c.category] ?? []).map((d) => ({ ...d, skills: c.skills.filter((s) => s.type !== "inferred") })),
  );
  // Preferences only reorder directions the person's skills already support: interests first, then working-style match.
  const styleMatch = (d: { styles: DimensionKey[] }) => d.styles.filter((k) => leadingKeys.has(k)).length;
  candidates.sort((a, b) => Number(interests.has(b.area)) - Number(interests.has(a.area)) || styleMatch(b) - styleMatch(a));
  const seen = new Set<string>();
  const directions = candidates
    .filter((d) => (seen.has(d.name) ? false : (seen.add(d.name), true)))
    .slice(0, 3)
    .map((d) => {
      const matched = d.styles.filter((k) => leadingKeys.has(k));
      return {
        name: d.name,
        area: d.area,
        why: `Your ${d.skills
          .slice(0, 2)
          .map((s) => `${s.name.toLowerCase()} (${s.type})`)
          .join(" and ")} ${d.skills.length === 1 ? "is" : "are"} a real starting point for this.`,
        skillIds: d.skills.map((s) => s.id),
        styleFit: matched.length
          ? `This often suits people with your preference for ${matched.map((k) => dimensions[k].label.toLowerCase()).join(" and ")}, though there are roles for every working style here.`
          : "There are roles for many working styles in this direction, so you can shape it around how you like to work.",
        styleKeys: matched as StyleKey[],
        stageNote: stageNote(input.ageBand),
      };
    });

  return {
    summary: `This is a demo combined profile built from simple rules. Your strongest area looks like ${(
      themeTitles[ranked[0]?.category] ?? "your skills"
    ).toLowerCase()}, and the directions below build on the skills you have shown or told us about. The full AI analysis gives a more personal result.`,
    strengths,
    workStyle,
    directions,
    traitProfile: buildDemoTraits(input),
  };
}
