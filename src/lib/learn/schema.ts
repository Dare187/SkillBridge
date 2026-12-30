import { z } from "zod";

/**
 * Skill paths: pick one skill and follow short steps to learn it. Each step sends the person straight to one
 * lesson, gives them something to make, and opens the next step once they send in what they did.
 * The number of days isn't fixed: it depends on the skill and on the time the person has each day.
 */

/** A YouTube video or playlist. Title and channel are checked against YouTube by scripts/check-links.mts. */
export type Video = { title: string; channel: string; url: string; /** Seconds in, when one part teaches the step. */ start?: number };

export type LearnStep = {
  id: string;
  title: string;
  /** Time for the lesson and the task together. An estimate, shown as "about". */
  minutes: number;
  /** Exactly where to go. Only links a person has checked; never written by AI. */
  resource: { title: string; provider: string; kind: "video" | "lesson"; url: string; note?: string };
  /** Another way to learn the step: the part of a video that teaches it, then courses for the whole skill. */
  videos?: Video[];
  /** What to do after the lesson. */
  task: string;
  /** What to send in. */
  proof: string;
  /** One quick question. The answer stays on the server. */
  check: { question: string; options: string[]; answer: number; why: string };
};

export type SkillPath = {
  id: string;
  name: string;
  summary: string;
  /** What the person can do at the end. */
  outcome: string;
  /** The app or site they practise in. */
  app: { name: string; url: string; note: string };
  /** Skill names in career results that this path helps with. */
  matches: RegExp;
  steps: LearnStep[];
};

export const minutesOptions = [30, 60, 120] as const;
/** The recommended daily time. A skill set's standard number of days is worked out from it. */
export const STANDARD_MINUTES = 60;
export type MinutesPerDay = (typeof minutesOptions)[number];
export const NOTE_MIN = 20;
export const NOTE_MAX = 1500;

const minutes = z.union([z.literal(30), z.literal(60), z.literal(120)]);

export const startSchema = z.object({ skillId: z.string().min(1).max(60), minutesPerDay: minutes });

export const trackRequestSchema = z.object({ trackId: z.string().min(1).max(60), minutesPerDay: minutes });

export const stepProofSchema = z.object({
  skillId: z.string().min(1).max(60),
  stepId: z.string().min(1).max(60),
  answer: z.number().int().min(0).max(9),
  note: z
    .string()
    .trim()
    .min(NOTE_MIN, `Write at least ${NOTE_MIN} characters about what you did`)
    .max(NOTE_MAX, `Keep it under ${NOTE_MAX.toLocaleString("en")} characters`),
  link: z.string().trim().max(600).optional().default(""),
});
export type StepProofInput = z.output<typeof stepProofSchema>;

const doneSchema = z.object({ note: z.string(), link: z.string().nullable().default(null), at: z.string() });
export type StepDone = z.infer<typeof doneSchema>;

/** What is saved on the profile: the chosen skill set, one daily time for everything, and finished steps by skill. */
export const learningSchema = z.object({
  track: z.string().nullable().default(null),
  minutesPerDay: minutes.default(60),
  /** Skills the person says they already have, used to match opportunities. */
  have: z.array(z.string()).default([]),
  skills: z.record(z.string(), z.object({ startedAt: z.string(), done: z.record(z.string(), doneSchema).default({}) })).default({}),
});
export type Learning = z.infer<typeof learningSchema>;
