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

export const situations = [
  { id: "student", label: "Student" },
  { id: "graduate", label: "Graduate" },
  { id: "employed", label: "Employed" },
  { id: "self-employed", label: "Self-employed" },
  { id: "unemployed", label: "Unemployed" },
  { id: "learning", label: "Learning a new skill" },
  { id: "other", label: "Other" },
] as const;
export type Situation = (typeof situations)[number]["id"];

export const educationLevels = [
  { id: "secondary", label: "Secondary school" },
  { id: "ond-nce", label: "OND or NCE" },
  { id: "hnd-degree", label: "HND or bachelor's degree" },
  { id: "postgraduate", label: "Postgraduate" },
  { id: "vocational", label: "Vocational or apprenticeship" },
  { id: "self-taught", label: "Self-taught" },
  { id: "none", label: "No formal education" },
] as const;
export type EducationLevel = (typeof educationLevels)[number]["id"];

const short = (max: number) => z.string().trim().max(max, `Keep this under ${max} characters`).default("");

export const aboutSchema = z.object({
  ageBand: z.enum(ageBandIds).nullable().default(null),
  guardianConsent: guardianConsentSchema.nullable().default(null),
  // Onboarding screen 1 and 2. All optional: having no degree never counts against anyone.
  name: short(60),
  location: short(80),
  situation: z.enum(situations.map((s) => s.id) as [Situation, ...Situation[]]).nullable().default(null),
  educationLevel: z.enum(educationLevels.map((e) => e.id) as [EducationLevel, ...EducationLevel[]]).nullable().default(null),
  fieldOfStudy: short(80),
  qualification: short(120),
  /** Set only for the fictional hackathon demo profile, so every page can label it. */
  demo: z.boolean().default(false),
});

export type About = z.infer<typeof aboutSchema>;
export const emptyAbout = (): About => aboutSchema.parse({});

/** What the person can change from onboarding and My Profile. */
export const basicsSchema = z.object({
  name: z.string().trim().max(60).optional(),
  location: z.string().trim().max(80).optional(),
  situation: z.enum(situations.map((s) => s.id) as [Situation, ...Situation[]]).nullable().optional(),
  educationLevel: z.enum(educationLevels.map((e) => e.id) as [EducationLevel, ...EducationLevel[]]).nullable().optional(),
  fieldOfStudy: z.string().trim().max(80).optional(),
  qualification: z.string().trim().max(120).optional(),
});

/** Under-18s can share files and links only after a guardian has agreed. */
export const canShareEvidence = (about: About) => !isMinor(about.ageBand) || !!about.guardianConsent?.confirmed;
