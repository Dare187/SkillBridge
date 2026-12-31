import { z } from "zod";
import { ageBands, type AgeBand } from "@/lib/about/schema";

/** Skills people can say they already have, worded to match listings. Tech and online work first. */
export const ownSkills = [
  "Web development",
  "JavaScript",
  "Programming",
  "Data analysis",
  "Spreadsheets",
  "Graphic design",
  "Social media",
  "Digital marketing",
  "Content creation",
  "Video editing",
  "Photography",
  "Writing",
  "Customer service",
  "Sales",
  "Bookkeeping",
  "Teaching",
  "Event planning",
] as const;

export const ownSkillsSchema = z.object({
  skills: z.array(z.enum(ownSkills)).min(1, "Pick at least one skill").max(ownSkills.length),
  ageBand: z.enum(ageBands.map((a) => a.id) as [AgeBand, ...AgeBand[]], { error: "Pick your age range" }),
});

/** What finishing each skill path adds to the person's skills. */
export const skillFromPath: Record<string, (typeof ownSkills)[number]> = {
  "web-pages": "Web development",
  javascript: "JavaScript",
  react: "Web development",
  "node-backend": "Web development",
  "mobile-apps": "Programming",
  python: "Programming",
  sql: "Data analysis",
  "google-sheets": "Spreadsheets",
  "social-media-design": "Graphic design",
  "social-media-strategy": "Social media",
  "graphic-design": "Graphic design",
  "video-editing": "Video editing",
  "digital-marketing": "Digital marketing",
  "clear-writing": "Writing",
  "content-writing": "Content creation",
};
