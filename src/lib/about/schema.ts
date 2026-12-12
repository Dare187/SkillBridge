import { z } from "zod";

/**
 * Age is collected so recommendations fit the person's stage of life (school, first job, career change).
 * There is no minimum age. Under-18s need a parent's or guardian's consent before sharing files or
 * links (Nigeria Data Protection Act 2023), recorded here as a guardian confirmation.
 */
export const ageBands = [
  { id: "under-16", label: "Under 16", minor: true },
  { id: "16-17", label: "16 to 17", minor: true },
  { id: "18-24", label: "18 to 24", minor: false },
  { id: "25-34", label: "25 to 34", minor: false },
  { id: "35-plus", label: "35 or older", minor: false },
] as const;

export type AgeBand = (typeof ageBands)[number]["id"];
const ageBandIds = ageBands.map((a) => a.id) as [AgeBand, ...AgeBand[]];

export const isMinor = (band: AgeBand | null | undefined) => !!band && ageBands.find((a) => a.id === band)!.minor;

export const guardianConsentSchema = z.object({
  guardianName: z.string().trim().min(2, "Enter your parent's or guardian's name").max(80),
  confirmed: z.literal(true, { error: "Your parent or guardian needs to agree first" }),
  /** Set by the server. */
  at: z.string().optional(),
});

export const aboutSchema = z.object({
  ageBand: z.enum(ageBandIds).nullable().default(null),
  guardianConsent: guardianConsentSchema.nullable().default(null),
});

export type About = z.infer<typeof aboutSchema>;
export const emptyAbout = (): About => ({ ageBand: null, guardianConsent: null });

/** Under-18s can share files and links only after a guardian has agreed. */
export const canShareEvidence = (about: About) => !isMinor(about.ageBand) || !!about.guardianConsent?.confirmed;
