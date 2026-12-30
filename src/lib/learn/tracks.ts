import { findSkillPath } from "./catalogue";
import type { SkillPath } from "./schema";

/**
 * Skill sets: what a roadmap is built from. Each is a list of skill paths in the order to learn them, so the
 * standard number of days comes from the lessons themselves, not from a fixed 90. Only tech skills that can be
 * learned online for now. Finished steps belong to the skill, so two skill sets that share one share its progress.
 */
export type Track = {
  id: string;
  name: string;
  summary: string;
  outcome: string;
  /** What people can learn it on. */
  devices: string;
  skills: string[];
  /** Career titles this skill set leads to. */
  careers: RegExp;
};

export const tracks: Track[] = [
  {
    id: "web-development",
    name: "Web development",
    summary: "Build websites and small web apps.",
    outcome: "A styled website and a small web app on your own GitHub profile.",
    devices: "Best on a computer. You can read the lessons on a phone or tablet.",
    skills: ["web-pages", "css", "github", "javascript"],
    careers: /\b(web|front[- ]?end|full[- ]?stack|software|app) ?(site )?(developer|engineer|development)|web design/i,
  },
  {
    id: "social-media-management",
    name: "Social media management",
    summary: "Plan, design and run social media for a business.",
    outcome: "A set of designed posts, a one-month plan and a sheet to track results.",
    devices: "Phone, tablet or computer.",
    skills: ["social-media-design", "social-media-strategy", "google-sheets"],
    careers: /\b(social media|digital market|marketing|content|graphic design|community manager)/i,
  },
  {
    id: "python-programming",
    name: "Programming with Python",
    summary: "Learn to program and store data.",
    outcome: "Working Python programs, database queries and a GitHub profile to show them.",
    devices: "Best on a computer. You can read the lessons on a phone or tablet.",
    skills: ["python", "sql", "github"],
    careers: /\b(python|programmer|back[- ]?end|automation|software test)/i,
  },
  {
    id: "data-analysis",
    name: "Data analysis",
    summary: "Turn numbers into answers a business can use.",
    outcome: "A working tracker, a set of SQL queries and a Python program that reads real data.",
    devices: "Best on a computer. You can start the spreadsheet lessons on a phone or tablet.",
    skills: ["google-sheets", "sql", "python"],
    careers: /\b(data|analyst|analytics|bookkeep|account|finance|research assistant)/i,
  },
];

export const findTrack = (id: string | null | undefined) => tracks.find((t) => t.id === id) ?? null;
export const trackSkills = (t: Track): SkillPath[] => t.skills.map((id) => findSkillPath(id)!);
/** The skill set that leads to a career, or null when there isn't one yet. */
export const trackForCareer = (title: string) => tracks.find((t) => t.careers.test(title)) ?? null;
