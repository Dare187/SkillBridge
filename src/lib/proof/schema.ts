import { z } from "zod";
import type { AgeBand } from "@/lib/about/schema";
import type { CareerPath } from "@/lib/careers/schema";

/**
 * Stage 7: proof-of-work. Two or three practical projects for the person's chosen career path, each
 * with clear steps, what to hand in, and what to show employers. The person then adds their own proof
 * (a write-up, a public link or files). Proof is always labelled self-reported: SkillBridge does not
 * check it, so it is never called "verified".
 */

export const projectLevels = ["starter", "stretch"] as const;
export const levelInfo = {
  starter: { label: "Starter", detail: "A small first project you can finish in a week or two." },
  stretch: { label: "Stretch", detail: "A bigger project that pushes the skills you're building." },
} as const;

export type ProjectsInput = {
  path: CareerPath;
  haveSkills: string[];
  ageBand: AgeBand | null;
};

export const modelProjectsSchema = z.object({
  intro: z.string(),
  projects: z.array(
    z.object({
      title: z.string(),
      summary: z.string(),
      level: z.enum(projectLevels),
      skills: z.array(z.string()),
      steps: z.array(z.string()),
      deliverables: z.array(z.string()),
      evidence: z.array(z.string()),
      showEmployers: z.string(),
      hours: z.number(),
      tools: z.array(z.string()),
    }),
  ),
});
export type ModelProjects = z.infer<typeof modelProjectsSchema>;

const projectSchema = z.object({
  id: z.string(),
  title: z.string().min(3).max(100),
  summary: z.string().min(10).max(400),
  level: z.enum(projectLevels),
  skills: z.array(z.object({ skill: z.string(), skillKind: z.enum(["gap", "have"]) })).min(1).max(5),
  steps: z.array(z.string().min(10).max(300)).min(3).max(6),
  deliverables: z.array(z.string().min(3).max(200)).min(1).max(3),
  evidence: z.array(z.string().min(3).max(200)).min(1).max(4),
  showEmployers: z.string().min(10).max(400),
  hours: z.number().int().min(1).max(30),
  /** Suggested tools, described generically where possible. Added later, so older projects default to none. */
  tools: z.array(z.string().min(2).max(80)).max(5).default([]),
});
export type Project = z.infer<typeof projectSchema>;

export const projectsSchema = z.object({
  intro: z.string().min(10).max(600),
  projects: z.array(projectSchema).min(1).max(3),
});
export type Projects = z.infer<typeof projectsSchema>;

export type StoredProjects = {
  version: 1;
  id: string;
  projects: Projects;
  pathId: string;
  pathTitle: string;
  mode: "live" | "demo";
  careersCreatedAt: string;
  createdAt: string;
  removedClaims: number;
  /** Set when a connected account this was built on was disconnected: out of date, with its details removed. */
  withdrawn?: { platform: string; at: string };
};

/* ---------- The person's own proof ---------- */

export const proofStatuses = ["not-started", "in-progress", "done"] as const;
export type ProofStatus = (typeof proofStatuses)[number];
export const MAX_PROOF_FILES = 4;
export const MAX_NOTE = 1500;
/** Projects have three to six steps; step numbers are 0-based. */
export const MAX_STEPS = 6;

export const proofEntrySchema = z.object({
  status: z.enum(proofStatuses).default("not-started"),
  note: z.string().max(MAX_NOTE).default(""),
  link: z.string().max(600).nullable().default(null),
  uploadIds: z.array(z.string().max(64)).max(MAX_PROOF_FILES).default([]),
  /** Steps the person has ticked off. Added later, so older records default to none. */
  stepsDone: z.array(z.number().int().min(0).max(MAX_STEPS - 1)).max(MAX_STEPS).default([]),
  updatedAt: z.string().nullable().default(null),
});
export type ProofEntry = z.infer<typeof proofEntrySchema>;

/** A finished project from an earlier project list, kept so switching career path never loses finished work. */
export const archivedProofSchema = z.object({
  projectsId: z.string(),
  projectId: z.string(),
  pathTitle: z.string(),
  title: z.string(),
  summary: z.string(),
  skills: z.array(z.string()).default([]),
  entry: proofEntrySchema,
});
export type ArchivedProof = z.infer<typeof archivedProofSchema>;

export const projectProofSchema = z.object({
  projectsId: z.string(),
  items: z.record(z.string(), proofEntrySchema),
  /** Added later, so older records default to none. */
  /** Every finished project is kept: no cap, so nothing drops off My Profile after many career switches. */
  archive: z.array(archivedProofSchema).default([]),
});
export type ProjectProof = z.infer<typeof projectProofSchema>;

export const proofUpdateSchema = z.object({
  projectId: z.string().min(1).max(100),
  status: z.enum(proofStatuses).optional(),
  note: z.string().max(MAX_NOTE).optional(),
  link: z.string().max(600).nullable().optional(),
  uploadIds: z.array(z.string().max(64)).max(MAX_PROOF_FILES).optional(),
  stepsDone: z.array(z.number().int().min(0).max(MAX_STEPS - 1)).max(MAX_STEPS).optional(),
});
export type ProofUpdate = z.infer<typeof proofUpdateSchema>;

/** A write-up counts as proof once it says something concrete. */
export const MIN_NOTE_FOR_PROOF = 40;
export const hasProof = (e: Pick<ProofEntry, "note" | "link" | "uploadIds">) =>
  e.note.trim().length >= MIN_NOTE_FOR_PROOF || !!e.link || e.uploadIds.length > 0;

/** A finished project counts only when it is marked done and still has proof. */
export const isCompleted = (e: Pick<ProofEntry, "status" | "note" | "link" | "uploadIds">) => e.status === "done" && hasProof(e);
