import "server-only";
import { personTexts } from "./skills-service";
import { randomUUID } from "node:crypto";
import { and, count, desc, eq, gte } from "drizzle-orm";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { getDb, schema } from "@/lib/db";
import type { ProfileRow } from "@/lib/db/schema";
import { AI_MODEL, AiError, aiMode, anthropic, toAiError } from "@/lib/ai/client";
import { buildDemoRoadmap } from "@/lib/roadmap/demo";
import { buildRoadmapUserMessage, ROADMAP_SYSTEM_PROMPT } from "@/lib/roadmap/prompt";
import {
  allProgressSchema,
  modelRoadmapSchema,
  type AllProgress,
  type HoursPerWeek,
  type ModelRoadmap,
  type RoadmapInput,
  type RoadmapProgress,
  type StoredRoadmap,
} from "@/lib/roadmap/schema";
import { validateRoadmap, type ValidatedRoadmap } from "@/lib/roadmap/validate";
import { applicationOf } from "@/lib/skills/schema";
import { latestCareers } from "./careers-service";
import { profileAbout } from "./profile-view";

const KIND = "roadmap";
const DAILY_LIMIT = Number(process.env.SKILLBRIDGE_DAILY_ANALYSIS_LIMIT ?? 10);

/** The chosen path from the latest career paths, plus the person's skills it uses and their age range. */
export async function roadmapInput(row: ProfileRow, pathId: string, hoursPerWeek: HoursPerWeek): Promise<RoadmapInput | null> {
  const careers = await latestCareers(row.id);
  const path = careers?.careers.paths.find((p) => p.id === pathId);
  if (!careers || !path) return null;
  const byId = new Map(careers.skills.map((s) => [s.id, s]));
  const matched = path.matchedSkills.map((m) => byId.get(m.skillId)).filter((s) => !!s);
  const haveSkills = matched.map((s) => s!.name);
  const practiseSkills = matched.filter((s) => ["theoretical", "assisted"].includes(applicationOf(s!))).map((s) => s!.name);
  return { path, haveSkills, practiseSkills, hoursPerWeek, ageBand: profileAbout(row).ageBand };
}

export async function latestRoadmap(profileId: string): Promise<StoredRoadmap | null> {
  return (await roadmapsByPath(profileId))[0] ?? null;
}

/** The latest roadmap for each career path, most recent first. A person can keep one roadmap per path. */
export async function roadmapsByPath(profileId: string): Promise<StoredRoadmap[]> {
  const rows = await (await getDb())
    .select()
    .from(schema.analyses)
    .where(and(eq(schema.analyses.profileId, profileId), eq(schema.analyses.kind, KIND)))
    .orderBy(desc(schema.analyses.createdAt))
    .limit(40);
  const seen = new Set<string>();
  const out: StoredRoadmap[] = [];
  for (const row of rows) {
    const data = row.data as StoredRoadmap | undefined;
    if (data?.version !== 1 || seen.has(data.pathId)) continue;
    seen.add(data.pathId);
    out.push(data);
  }
  return out;
}

function allProgress(row: ProfileRow): AllProgress {
  const parsed = allProgressSchema.safeParse(row.roadmapProgress);
  return parsed.success ? parsed.data : {};
}

/** Ticked tasks for one roadmap. */
export function roadmapProgress(row: ProfileRow, roadmap: StoredRoadmap | null): RoadmapProgress | null {
  if (!roadmap) return null;
  return { roadmapId: roadmap.id, done: allProgress(row)[roadmap.id] ?? [] };
}

/** How far through each roadmap the person is. */
export function roadmapSummaries(row: ProfileRow, roadmaps: StoredRoadmap[]) {
  const progress = allProgress(row);
  return roadmaps.map((r) => {
    const ids = r.roadmap.phases.flatMap((p) => p.weeks.flatMap((w) => w.tasks.map((t) => t.id)));
    const done = new Set(progress[r.id] ?? []);
    return { id: r.id, pathId: r.pathId, pathTitle: r.pathTitle, hoursPerWeek: r.hoursPerWeek, total: ids.length, done: ids.filter((id) => done.has(id)).length };
  });
}

export async function setTaskDone(row: ProfileRow, taskId: string, done: boolean, roadmapId?: string): Promise<RoadmapProgress> {
  const roadmaps = await roadmapsByPath(row.id);
  const roadmap = roadmapId ? roadmaps.find((r) => r.id === roadmapId) : roadmaps[0];
  if (!roadmap) throw new AiError("No roadmap", "Make a roadmap first.", 409);
  const known = roadmap.roadmap.phases.some((p) => p.weeks.some((w) => w.tasks.some((t) => t.id === taskId)));
  if (!known) throw new AiError("Unknown task", "That task isn't on your roadmap.", 400);
  const all = allProgress(row);
  const set = new Set(all[roadmap.id] ?? []);
  if (done) set.add(taskId);
  else set.delete(taskId);
  // Keep progress only for the roadmaps still in use.
  const next: AllProgress = {};
  for (const r of roadmaps) if (all[r.id]?.length) next[r.id] = all[r.id];
  next[roadmap.id] = [...set];
  await (await getDb())
    .update(schema.profiles)
    .set({ roadmapProgress: next, updatedAt: new Date().toISOString() })
    .where(eq(schema.profiles.id, row.id));
  return { roadmapId: roadmap.id, done: next[roadmap.id] };
}

async function runsToday(profileId: string): Promise<number> {
  const since = new Date(Date.now() - 86_400_000).toISOString();
  const [row] = await (await getDb())
    .select({ n: count() })
    .from(schema.analyses)
    .where(and(eq(schema.analyses.profileId, profileId), eq(schema.analyses.kind, KIND), gte(schema.analyses.createdAt, since)));
  return row?.n ?? 0;
}

async function callModel(input: RoadmapInput): Promise<ModelRoadmap | null> {
  const response = await anthropic().beta.messages.parse({
    model: AI_MODEL,
    max_tokens: 16000,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    output_config: { effort: "medium", format: betaZodOutputFormat(modelRoadmapSchema) },
    system: ROADMAP_SYSTEM_PROMPT,
    messages: [{ role: "user", content: buildRoadmapUserMessage(input) }],
  });
  if (response.stop_reason === "refusal") {
    throw new AiError("Model refused roadmap", "We couldn't make a roadmap. Please try another career path.", 422);
  }
  if (response.stop_reason === "max_tokens") return null;
  return response.parsed_output ?? null;
}

/** Make a 90-day roadmap for one career path. Reuses the latest one when nothing changed. */
export async function runRoadmap(
  row: ProfileRow,
  { pathId, hoursPerWeek, force = false }: { pathId: string; hoursPerWeek: HoursPerWeek; force?: boolean },
): Promise<StoredRoadmap> {
  const careers = await latestCareers(row.id);
  if (!careers) throw new AiError("Roadmap not ready", "See your career paths first, then pick one for your roadmap.", 409);
  const input = await roadmapInput(row, pathId, hoursPerWeek);
  if (!input) throw new AiError("Unknown path", "That career path isn't in your latest results. Please pick one again.", 400);

  const mode = aiMode();
  const existing = (await roadmapsByPath(row.id)).find((r) => r.pathId === pathId);
  if (
    !force &&
    existing &&
    existing.pathId === pathId &&
    existing.hoursPerWeek === hoursPerWeek &&
    existing.careersCreatedAt === careers.createdAt &&
    existing.mode === mode &&
    !existing.withdrawn
  ) {
    return existing;
  }
  if ((await runsToday(row.id)) >= DAILY_LIMIT) {
    throw new AiError("Daily roadmap limit reached", "You've reached today's limit. Please try again tomorrow.", 429);
  }

  let validated: ValidatedRoadmap | null = null;
  // The person's own words: AI text may only repeat figures found here.
  const own = await personTexts(row);
  if (mode === "demo") {
    validated = validateRoadmap(buildDemoRoadmap(input), input, own);
  } else {
    try {
      for (let attempt = 0; attempt < 2 && !validated; attempt++) {
        const raw = await callModel(input);
        if (raw) validated = validateRoadmap(raw, input, own);
        if (!validated) console.warn(`[roadmap] attempt ${attempt + 1} produced no valid result`);
      }
    } catch (error) {
      const aiError = toAiError(error);
      console.error("[roadmap]", aiError.message);
      throw aiError;
    }
  }
  if (!validated) throw new AiError("No valid roadmap", "We couldn't build a roadmap for this path. Please try again.", 422);

  const stored: StoredRoadmap = {
    version: 1,
    id: randomUUID(),
    roadmap: validated.roadmap,
    pathId,
    pathTitle: input.path.title,
    hoursPerWeek,
    mode,
    careersCreatedAt: careers.createdAt,
    createdAt: new Date().toISOString(),
    removedClaims: validated.removedClaims,
  };
  await (await getDb())
    .insert(schema.analyses)
    .values({ id: randomUUID(), profileId: row.id, kind: KIND, mode, inputHash: `${pathId}:${hoursPerWeek}:${careers.createdAt}`, data: stored, createdAt: stored.createdAt });
  return stored;
}
