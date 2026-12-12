import { z } from "zod";
import { careerInterestAreas, experienceSectionKeys, type ExperienceSectionKey } from "./sections";

export const LIMITS = {
  title: 120,
  organisation: 120,
  period: 60,
  description: 2000,
  minDescription: 20,
  entriesPerSection: 10,
  interests: 1500,
} as const;

const trimmed = (max: number) => z.string().trim().max(max, `Keep this under ${max} characters`);

export const experienceEntrySchema = z.object({
  id: z.string().min(1).max(64),
  title: trimmed(LIMITS.title).min(2, "Add a short title"),
  organisation: trimmed(LIMITS.organisation).default(""),
  period: trimmed(LIMITS.period).default(""),
  description: trimmed(LIMITS.description).default(""),
});

const sectionShape = Object.fromEntries(
  experienceSectionKeys.map((key) => [key, z.array(experienceEntrySchema).max(LIMITS.entriesPerSection).default([])]),
) as Record<ExperienceSectionKey, z.ZodDefault<z.ZodArray<typeof experienceEntrySchema>>>;

/** Shape accepted when saving (drafts allowed). */
export const experienceSchema = z.object({
  ...sectionShape,
  careerInterests: z
    .object({
      areas: z.array(z.enum(careerInterestAreas)).max(careerInterestAreas.length).default([]),
      notes: trimmed(LIMITS.interests).default(""),
    })
    .default({ areas: [], notes: "" }),
});

export type ExperienceEntry = z.infer<typeof experienceEntrySchema>;
export type Experience = z.infer<typeof experienceSchema>;

export function emptyExperience(): Experience {
  return experienceSchema.parse({});
}

export type ReadinessProblem = { section: ExperienceSectionKey | "careerInterests" | "overall"; message: string };

/**
 * Whether the experience is complete enough to analyse. The AI may only use what the user wrote,
 * so we need real descriptions, not just titles.
 */
export function experienceReadiness(experience: Experience): { ready: boolean; problems: ReadinessProblem[] } {
  const problems: ReadinessProblem[] = [];
  let described = 0;

  for (const key of experienceSectionKeys) {
    for (const entry of experience[key]) {
      if (entry.description.length < LIMITS.minDescription) {
        problems.push({ section: key, message: `Add a few more words about “${entry.title}” (at least ${LIMITS.minDescription} characters).` });
      } else {
        described++;
      }
    }
  }

  if (described === 0) {
    problems.unshift({ section: "overall", message: "Add at least one experience with a short description of what you did." });
  }

  if (experience.careerInterests.areas.length === 0 && experience.careerInterests.notes.length === 0) {
    problems.push({ section: "careerInterests", message: "Pick at least one career area or describe what interests you." });
  }

  return { ready: problems.length === 0, problems };
}
