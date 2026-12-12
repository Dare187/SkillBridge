import { z } from "zod";

/**
 * The ten-trait profile from the career engine spec. Each trait is scored 1 to 5 from what the
 * person has actually shown or told us, never from the work-preference check alone, and a trait
 * with no evidence is "not yet established" rather than scored low. This is a reflection of the
 * evidence so far, not a clinical or validated personality test.
 */
export const traitKeys = [
  "analytical",
  "creativity",
  "communication",
  "leadership",
  "organisation",
  "adaptability",
  "curiosity",
  "independence",
  "collaboration",
  "problemSolving",
] as const;
export type TraitKey = (typeof traitKeys)[number];

export const traitInfo: Record<TraitKey, { label: string; atWork: string }> = {
  analytical: { label: "Analytical thinking", atWork: "Making sense of information, numbers and patterns." },
  creativity: { label: "Creativity and innovation", atWork: "Coming up with ideas and making new things." },
  communication: { label: "Communication and interpersonal ability", atWork: "Explaining things and working well with people." },
  leadership: { label: "Leadership and initiative", atWork: "Taking charge and getting things started." },
  organisation: { label: "Organisation and attention to detail", atWork: "Keeping work, records and plans in order." },
  adaptability: { label: "Adaptability and resilience", atWork: "Handling change and keeping going when things are hard." },
  curiosity: { label: "Curiosity and learning orientation", atWork: "Learning new things, often on your own." },
  independence: { label: "Independence and self-direction", atWork: "Working on your own initiative without close supervision." },
  collaboration: { label: "Collaboration and teamwork", atWork: "Working with others towards a shared goal." },
  problemSolving: { label: "Practical problem-solving", atWork: "Fixing real problems with what you have." },
};

export const scoreMeaning: Record<number, string> = {
  1: "Very limited evidence so far",
  2: "Emerging",
  3: "Moderately shown",
  4: "Strongly shown",
  5: "Exceptionally strong evidence",
};

/** Shape requested from the model. A score of 0 means "not yet established". */
export const modelTraitsSchema = z.object({
  traits: z.array(
    z.object({
      key: z.enum(traitKeys),
      score: z.number(),
      interpretation: z.string(),
      skillIds: z.array(z.string()),
      professionalUse: z.string(),
      development: z.string(),
    }),
  ),
  personalitySummary: z.string(),
  motivations: z.array(z.string()),
  developmentAreas: z.array(z.string()),
});
export type ModelTraits = z.infer<typeof modelTraitsSchema>;

export const traitProfileSchema = z.object({
  traits: z
    .array(
      z.object({
        key: z.enum(traitKeys),
        /** null = not yet established: not enough evidence to score. */
        score: z.number().int().min(1).max(5).nullable(),
        interpretation: z.string().max(300),
        skillIds: z.array(z.string()).max(5),
        professionalUse: z.string().max(240),
        development: z.string().max(240),
      }),
    )
    .length(10),
  dominant: z.array(z.enum(traitKeys)).max(3),
  secondary: z.array(z.enum(traitKeys)).max(3),
  personalitySummary: z.string().min(20).max(600),
  motivations: z.array(z.string().min(3).max(160)).max(4),
  developmentAreas: z.array(z.string().min(3).max(160)).max(4),
});
export type TraitProfile = z.infer<typeof traitProfileSchema>;
