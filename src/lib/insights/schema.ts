import { z } from "zod";
import type { AgeBand } from "@/lib/about/schema";
import { careerInterestAreas } from "@/lib/experience/sections";
import { dimensions, type DimensionKey, type SettingKey } from "@/lib/preferences/questions";
import type { PreferenceLevel } from "@/lib/preferences/scoring";
import type { ApplicationLevel, SkillLevel, SkillType } from "@/lib/skills/schema";
import { modelTraitsSchema, traitProfileSchema } from "@/lib/traits/schema";

/**
 * Stage 4: the combined profile. Skills (what the person can do, with evidence) and work
 * preferences (how they like to work) are brought together. The rule that shapes everything:
 * preferences describe the environment someone may enjoy; they never decide capability.
 */

export const styleKeys = [...(Object.keys(dimensions) as DimensionKey[]), "setting"] as const;
export type StyleKey = (typeof styleKeys)[number];

/** What the analysis is built from. Built on the server from the profile; never from the browser. */
export type InsightsInput = {
  skills: Array<{
    id: string;
    name: string;
    category: string;
    type: SkillType;
    confirmed: boolean;
    addedByYou: boolean;
    explanation: string;
    level?: SkillLevel;
    application?: ApplicationLevel;
  }>;
  preferences: {
    dimensions: Array<{ key: DimensionKey; label: string; average: number; level: PreferenceLevel; summary: string }>;
    setting: { key: SettingKey; label: string };
  };
  ageBand: AgeBand | null;
  interests: { areas: string[]; notes: string };
};

/** Shape requested from the model. Length rules are applied by `validateInsights`. */
export const modelInsightsSchema = z.object({
  summary: z.string(),
  strengths: z.array(
    z.object({
      title: z.string(),
      explanation: z.string(),
      skillIds: z.array(z.string()),
    }),
  ),
  workStyle: z.array(
    z.object({
      key: z.enum(styleKeys),
      insight: z.string(),
    }),
  ),
  directions: z.array(
    z.object({
      name: z.string(),
      area: z.enum(careerInterestAreas),
      why: z.string(),
      skillIds: z.array(z.string()),
      styleFit: z.string(),
      styleKeys: z.array(z.enum(styleKeys)),
      stageNote: z.string(),
    }),
  ),
  /** The ten-trait profile, scored from evidence. */
  traitProfile: modelTraitsSchema,
});
export type ModelInsights = z.infer<typeof modelInsightsSchema>;

export const insightsSchema = z.object({
  summary: z.string().min(20).max(700),
  strengths: z
    .array(
      z.object({
        title: z.string().min(3).max(80),
        explanation: z.string().min(10).max(400),
        skillIds: z.array(z.string()).min(1).max(6),
      }),
    )
    .min(1)
    .max(4),
  workStyle: z
    .array(z.object({ key: z.enum(styleKeys), insight: z.string().min(10).max(300) }))
    .max(styleKeys.length),
  directions: z
    .array(
      z.object({
        id: z.string(),
        name: z.string().min(3).max(80),
        area: z.enum(careerInterestAreas),
        why: z.string().min(10).max(500),
        skillIds: z.array(z.string()).min(1).max(6),
        styleFit: z.string().min(10).max(400),
        styleKeys: z.array(z.enum(styleKeys)).max(styleKeys.length),
        stageNote: z.string().min(10).max(300),
        /** True when the person listed this area as an interest. Interests never count as skill evidence. */
        matchesInterest: z.boolean(),
      }),
    )
    .min(1)
    .max(4),
  /** Missing on combined profiles made before the trait profile was added. */
  traitProfile: traitProfileSchema.nullable().default(null),
});
export type Insights = z.infer<typeof insightsSchema>;

export type StoredInsights = {
  version: 1;
  insights: Insights;
  mode: "live" | "demo";
  inputHash: string;
  createdAt: string;
  /** Model statements dropped by validation (unknown skills, capability claims from preferences, etc.). */
  removedClaims: number;
  /** The skills as they were when this was made, so the page can name them even if later removed. */
  skills: Array<{ id: string; name: string; type: SkillType; confirmed: boolean }>;
};

export const directionId = (name: string) =>
  name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 60);
