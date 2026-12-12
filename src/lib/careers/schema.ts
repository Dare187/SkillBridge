import { z } from "zod";
import { careerInterestAreas } from "@/lib/experience/sections";
import type { InsightsInput } from "@/lib/insights/schema";
import type { SkillType } from "@/lib/skills/schema";

/**
 * Stage 5: career paths and skill gaps. Each path is a specific, realistic role built on skills the
 * person has shown or reported, with the gaps to close and age-appropriate ways in. Preferences may
 * reorder paths and describe fit; they never decide capability or count as a skill.
 */

export type CareersInput = InsightsInput & {
  /** Directions from the combined profile, if it has been made. Context only. */
  directions: string[];
};

export const gapImportance = ["essential", "helpful"] as const;

export const modelCareersSchema = z.object({
  intro: z.string(),
  paths: z.array(
    z.object({
      title: z.string(),
      area: z.enum(careerInterestAreas),
      summary: z.string(),
      whyFit: z.string(),
      styleFit: z.string(),
      matchedSkills: z.array(z.object({ skillId: z.string(), how: z.string() })),
      gaps: z.array(
        z.object({
          name: z.string(),
          importance: z.enum(gapImportance),
          why: z.string(),
          howToBuild: z.string(),
        }),
      ),
      entryRoutes: z.array(z.string()),
    }),
  ),
});
export type ModelCareers = z.infer<typeof modelCareersSchema>;

/** How close someone is today, worked out from the evidence (not chosen by the AI). */
export const readinessLevels = ["strong-start", "some-groundwork", "bigger-step"] as const;
export type Readiness = (typeof readinessLevels)[number];

export const careersSchema = z.object({
  intro: z.string().min(10).max(600),
  paths: z
    .array(
      z.object({
        id: z.string(),
        title: z.string().min(3).max(80),
        area: z.enum(careerInterestAreas),
        summary: z.string().min(10).max(400),
        whyFit: z.string().min(10).max(500),
        styleFit: z.string().min(10).max(400),
        matchedSkills: z.array(z.object({ skillId: z.string(), how: z.string().min(5).max(240) })).min(1).max(6),
        gaps: z
          .array(z.object({ name: z.string().min(2).max(60), importance: z.enum(gapImportance), why: z.string().min(10).max(300), howToBuild: z.string().min(10).max(300) }))
          .max(5),
        entryRoutes: z.array(z.string().min(5).max(200)).min(1).max(4),
        readiness: z.enum(readinessLevels),
        matchesInterest: z.boolean(),
      }),
    )
    .min(1)
    .max(3),
});
export type Careers = z.infer<typeof careersSchema>;
export type CareerPath = Careers["paths"][number];

export type StoredCareers = {
  version: 1;
  careers: Careers;
  mode: "live" | "demo";
  inputHash: string;
  createdAt: string;
  removedClaims: number;
  skills: Array<{ id: string; name: string; type: SkillType; confirmed: boolean }>;
};

export const readinessInfo: Record<Readiness, { label: string; detail: string }> = {
  "strong-start": { label: "Strong start", detail: "You already have several of the skills this needs." },
  "some-groundwork": { label: "Some groundwork", detail: "You have a base to build on, with a few skills to add." },
  "bigger-step": { label: "Bigger step", detail: "A real option, with more to learn first." },
};
