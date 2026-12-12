import { z } from "zod";
import { careerInterestAreas } from "@/lib/experience/sections";
import type { InsightsInput } from "@/lib/insights/schema";
import type { ApplicationLevel, SkillType } from "@/lib/skills/schema";
import { suitabilitySchema } from "./suitability";

/**
 * Stage 5: career paths and skill gaps. Each path is a specific, realistic role built on skills the
 * person has shown or reported, with the gaps to close and age-appropriate ways in. Preferences may
 * reorder paths and describe fit; they never decide capability or count as a skill.
 */

export type CareersInput = InsightsInput & {
  /** Directions from the combined profile, if it has been made. Context only. */
  directions: string[];
  /** Education entries the person wrote, for the education part of the score. Optional for older callers. */
  education?: Array<{ title: string; organisation: string; period: string; description: string }>;
};

export const gapImportance = ["essential", "helpful"] as const;
/** Kinds of gap, from the career engine spec. */
export const gapTypes = ["technical", "industry-knowledge", "certification", "soft-skill", "practical-experience"] as const;
export const gapTypeLabels: Record<(typeof gapTypes)[number], string> = {
  technical: "Technical skill",
  "industry-knowledge": "Industry knowledge",
  certification: "Certification or qualification",
  "soft-skill": "Soft skill",
  "practical-experience": "Practical experience",
};
export const difficultyLevels = ["low", "moderate", "high"] as const;
export type Difficulty = (typeof difficultyLevels)[number];
export const difficultyInfo: Record<Difficulty, { label: string; detail: string }> = {
  low: { label: "Low", detail: "Your existing skills and experience give you a strong foundation." },
  moderate: { label: "Moderate", detail: "Some more learning and practical experience are needed." },
  high: { label: "High", detail: "Significant learning, qualifications or industry exposure may be needed." },
};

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
          type: z.enum(gapTypes),
          why: z.string(),
          howToBuild: z.string(),
        }),
      ),
      entryRoutes: z.array(z.string()),
      responsibilities: z.array(z.string()),
      industries: z.array(z.string()),
      difficulty: z.enum(difficultyLevels),
      difficultyReason: z.string(),
      opportunities: z.object({ jobTitles: z.array(z.string()), progression: z.string(), independentWork: z.string() }),
      /** Scores 1-5 for the parts of the suitability score the evidence can't compute. 0 = not enough information. */
      fit: z.object({
        personality: z.number(),
        personalityReason: z.string(),
        education: z.number(),
        educationReason: z.string(),
        opportunity: z.number(),
        opportunityReason: z.string(),
      }),
      future: z.object({
        lasting: z.array(z.string()),
        automation: z.array(z.string()),
        emerging: z.array(z.string()),
        futureProofing: z.string(),
      }),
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
          .array(
            z.object({
              name: z.string().min(2).max(60),
              importance: z.enum(gapImportance),
              type: z.enum(gapTypes).default("practical-experience"),
              why: z.string().min(10).max(300),
              howToBuild: z.string().min(10).max(300),
            }),
          )
          .max(5),
        entryRoutes: z.array(z.string().min(5).max(200)).min(1).max(4),
        readiness: z.enum(readinessLevels),
        matchesInterest: z.boolean(),
        // Added for the career engine spec; older saved paths default these.
        responsibilities: z.array(z.string().min(3).max(200)).max(5).default([]),
        industries: z.array(z.string().min(2).max(120)).max(5).default([]),
        difficulty: z.object({ level: z.enum(difficultyLevels), reason: z.string().max(400) }).nullable().default(null),
        opportunities: z
          .object({ jobTitles: z.array(z.string().max(80)).max(5), progression: z.string().max(400), independentWork: z.string().max(400) })
          .nullable()
          .default(null),
        suitability: suitabilitySchema.nullable().default(null),
        future: z
          .object({
            lasting: z.array(z.string().max(200)).max(4),
            automation: z.array(z.string().max(200)).max(4),
            emerging: z.array(z.string().max(200)).max(4),
            futureProofing: z.string().max(500),
          })
          .nullable()
          .default(null),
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
  skills: Array<{ id: string; name: string; type: SkillType; confirmed: boolean; application?: ApplicationLevel }>;
};

export const readinessInfo: Record<Readiness, { label: string; detail: string }> = {
  "strong-start": { label: "Strong start", detail: "You already have several of the skills this needs." },
  "some-groundwork": { label: "Some groundwork", detail: "You have a base to build on, with a few skills to add." },
  "bigger-step": { label: "Bigger step", detail: "A real option, with more to learn first." },
};
