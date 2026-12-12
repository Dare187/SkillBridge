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

export type ReadinessProblem = {
  section: ExperienceSectionKey | "careerInterests" | "activities" | "about" | "overall";
  message: string;
};

/**
 * Problems in the written stories: every story needs a real description, because the AI may only
 * use what the person wrote. Stories are optional overall; see `discoveryReadiness`.
 */
export function experienceReadiness(experience: Experience): { ready: boolean; problems: ReadinessProblem[]; described: number } {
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

  return { ready: problems.length === 0, problems, described };
}
