import type { AgeBand } from "@/lib/about/schema";
import type { careerInterestAreas } from "@/lib/experience/sections";
import { dimensions } from "@/lib/preferences/questions";
import type { InsightsInput, ModelInsights, StyleKey } from "./schema";

/**
 * Demo mode (no AI key): a rule-based combined profile. Always labelled as a demo in the UI and
 * checked by the same validation as AI output. Directions come only from skill categories;
 * preferences only add notes about the kind of role someone may enjoy.
 */

type Area = (typeof careerInterestAreas)[number];

const directionsByCategory: Record<string, Array<{ name: string; area: Area }>> = {
  "Business and commercial": [
    { name: "Sales and business development", area: "Sales and business development" },
    { name: "Running a small business", area: "Entrepreneurship" },
  ],
  "Technical and digital": [
    { name: "Software and web development", area: "Technology and software" },
    { name: "IT support", area: "Trades and hands-on technical work" },
  ],
  Creative: [
    { name: "Content creation and digital media", area: "Design and creative media" },
    { name: "Digital marketing", area: "Marketing and communications" },
  ],
  Communication: [
    { name: "Teaching and training", area: "Education and training" },
    { name: "Communications and PR", area: "Marketing and communications" },
  ],
  Interpersonal: [
    { name: "Customer support", area: "Customer support and operations" },
    { name: "Community and social programmes", area: "Community and social impact" },
  ],
  "Organisation and planning": [
    { name: "Operations and administration", area: "Customer support and operations" },
    { name: "Events and project coordination", area: "Customer support and operations" },
  ],
  "Analytical and problem-solving": [
    { name: "Data and research", area: "Data and analysis" },
    { name: "Bookkeeping and finance support", area: "Finance and accounting" },
  ],
  Leadership: [{ name: "Team and programme coordination", area: "Community and social impact" }],
};

const themeTitles: Record<string, string> = {
  "Business and commercial": "Selling and running things",
  "Technical and digital": "Working with technology",
  Creative: "Creating content",
  Communication: "Explaining and presenting",
  Interpersonal: "Working with people",
  "Organisation and planning": "Organising and planning",
  "Analytical and problem-solving": "Making sense of information",
  Leadership: "Taking the lead",
};

const poleNotes: Record<string, string> = {
  Collaborative: "you may enjoy teams that plan and work closely together",
  Independent: "you may enjoy roles where you own a piece of work from start to finish",
  Analytical: "you may enjoy the parts that involve facts, numbers and step-by-step problem solving",
  Creative: "you may enjoy the parts that involve new ideas and trying things out",
  Structured: "you may enjoy organisations with clear plans and routines",
  Flexible: "you may enjoy places where priorities shift and you choose how to work",
  "People-oriented": "you may enjoy roles with plenty of contact with customers or colleagues",
  "Task-oriented": "you may enjoy roles where you can focus deeply on the work itself",
  "Fast and varied": "you may enjoy busy teams where every day is different",
  "Steady and predictable": "you may enjoy roles with a steady rhythm and time to do things properly",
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

  const leaning = input.preferences.dimensions.filter((d) => d.strength !== "balanced");
  const poles = leaning.map((d) => ({ key: d.key as StyleKey, pole: d.score < 0 ? dimensions[d.key].low : dimensions[d.key].high }));

  const strengths = ranked.slice(0, 3).map((c) => ({
    title: themeTitles[c.category] ?? c.category,
    explanation: `You have ${c.skills.length} skill${c.skills.length === 1 ? "" : "s"} in this area, including ${c.skills
      .slice(0, 2)
      .map((s) => s.name.toLowerCase())
      .join(" and ")}.`,
    skillIds: c.skills.map((s) => s.id),
  }));

  const workStyle = [
    ...poles.map((p) => ({ key: p.key, insight: `${poleNotes[p.pole].replace(/^you/, "You")}.` })),
    { key: "setting" as StyleKey, insight: settingNotes[input.preferences.setting.key] },
  ];

  const interests = new Set(input.interests.areas);
  const candidates = ranked.flatMap((c) =>
    (directionsByCategory[c.category] ?? []).map((d) => ({ ...d, skills: c.skills.filter((s) => s.type !== "inferred") })),
  );
  candidates.sort((a, b) => Number(interests.has(b.area)) - Number(interests.has(a.area)));
  const seen = new Set<string>();
  const directions = candidates
    .filter((d) => (seen.has(d.name) ? false : (seen.add(d.name), true)))
    .slice(0, 3)
    .map((d) => {
      const note = poles[0];
      return {
        name: d.name,
        area: d.area,
        why: `Your ${d.skills
          .slice(0, 2)
          .map((s) => `${s.name.toLowerCase()} (${s.type})`)
          .join(" and ")} ${d.skills.length === 1 ? "is" : "are"} a real starting point for this.`,
        skillIds: d.skills.map((s) => s.id),
        styleFit: note
          ? `Within this direction, ${poleNotes[note.pole]}. There are roles for every working style here.`
          : "You're comfortable working in different ways, which gives you plenty of room in this direction.",
        styleKeys: note ? [note.key] : [],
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
  };
}
