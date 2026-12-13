import { z } from "zod";
import type { AgeBand } from "@/lib/about/schema";
import type { CareerPath } from "@/lib/careers/schema";

/**
 * Stage 6: a 90-day roadmap for one chosen career path. Three phases of four weeks:
 * learn (days 1–30), build (31–60) and get opportunity-ready (61–90). Every task is tied to a
 * skill gap or a skill the person already has, and the weekly load fits the time they said they have.
 */

export const phaseIds = ["learn", "build", "ready"] as const;
export type PhaseId = (typeof phaseIds)[number];
export const phaseInfo: Record<PhaseId, { label: string; days: string; weeks: [number, number] }> = {
  learn: { label: "Learn", days: "Days 1–30", weeks: [1, 4] },
  build: { label: "Build", days: "Days 31–60", weeks: [5, 8] },
  ready: { label: "Get Ready", days: "Days 61–90", weeks: [9, 12] },
};

export const taskKinds = ["learn", "practise", "build", "share", "apply"] as const;
export const hoursOptions = [2, 4, 6, 10] as const;
export type HoursPerWeek = (typeof hoursOptions)[number];

export const roadmapRequestSchema = z.object({
  pathId: z.string().min(1).max(80),
  hoursPerWeek: z.union([z.literal(2), z.literal(4), z.literal(6), z.literal(10)]),
  force: z.boolean().optional(),
});

export type RoadmapInput = {
  path: CareerPath;
  /** Names of the skills the path uses, from the person's profile. */
  haveSkills: string[];
  /** Of those, skills known in theory or only practised with help: the roadmap adds practical assignments for them. */
  practiseSkills?: string[];
  hoursPerWeek: HoursPerWeek;
  ageBand: AgeBand | null;
};

export const modelRoadmapSchema = z.object({
  intro: z.string(),
  phases: z.array(
    z.object({
      phase: z.enum(phaseIds),
      goal: z.string(),
      milestone: z.string(),
      successIndicators: z.array(z.string()),
      weeks: z.array(
        z.object({
          week: z.number(),
          focus: z.string(),
          tasks: z.array(
            z.object({
              title: z.string(),
              detail: z.string(),
              kind: z.enum(taskKinds),
              hours: z.number(),
              skill: z.string(),
              output: z.string(),
            }),
          ),
        }),
      ),
    }),
  ),
});
export type ModelRoadmap = z.infer<typeof modelRoadmapSchema>;

const taskSchema = z.object({
  id: z.string(),
  title: z.string().min(3).max(100),
  detail: z.string().min(10).max(400),
  kind: z.enum(taskKinds),
  hours: z.number().min(0.5).max(10),
  skill: z.string().min(2).max(60),
  /** Whether the skill is one to build (a gap) or one they already have. */
  skillKind: z.enum(["gap", "have"]),
  output: z.string().min(3).max(200),
});

export const roadmapSchema = z.object({
  intro: z.string().min(10).max(600),
  phases: z
    .array(
      z.object({
        phase: z.enum(phaseIds),
        goal: z.string().min(10).max(300),
        milestone: z.string().min(10).max(300),
        /** How the person can tell the phase worked. Added later, so older roadmaps default to none. */
        successIndicators: z.array(z.string().min(5).max(200)).max(3).default([]),
        weeks: z
          .array(z.object({ week: z.number().int().min(1).max(12), focus: z.string().min(3).max(120), tasks: z.array(taskSchema).min(1).max(3) }))
          .min(2)
          .max(4),
      }),
    )
    .length(3),
});
export type Roadmap = z.infer<typeof roadmapSchema>;
export type RoadmapTask = z.infer<typeof taskSchema>;

export type StoredRoadmap = {
  version: 1;
  id: string;
  roadmap: Roadmap;
  pathId: string;
  pathTitle: string;
  hoursPerWeek: HoursPerWeek;
  mode: "live" | "demo";
  /** The career analysis this was built from, to tell when it is out of date. */
  careersCreatedAt: string;
  createdAt: string;
  removedClaims: number;
  /** Set when a connected account this was built on was disconnected: out of date, with its details removed. */
  withdrawn?: { platform: string; at: string };
};

/** Ticked tasks for one roadmap. */
export const roadmapProgressSchema = z.object({
  roadmapId: z.string(),
  done: z.array(z.string().max(20)).max(60),
});
export type RoadmapProgress = z.infer<typeof roadmapProgressSchema>;

/** Ticked tasks for every roadmap (one per career path), keyed by roadmap id. Older single-roadmap data is converted. */
export const allProgressSchema = z.preprocess(
  (v) => (v && typeof v === "object" && "roadmapId" in v ? { [(v as RoadmapProgress).roadmapId]: (v as RoadmapProgress).done } : v),
  z.record(z.string().max(64), z.array(z.string().max(20)).max(60)),
);
export type AllProgress = Record<string, string[]>;

export const progressActionSchema = z.object({ roadmapId: z.string().max(64).optional(), taskId: z.string().max(20), done: z.boolean() });
