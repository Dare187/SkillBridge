import { NextResponse } from "next/server";
import { aiMode, AiError } from "@/lib/ai/client";
import { roadmapRequestSchema } from "@/lib/roadmap/schema";
import { jsonError } from "@/lib/server/http";
import { latestCareers } from "@/lib/server/careers-service";
import { roadmapProgress, roadmapsByPath, roadmapSummaries, runRoadmap } from "@/lib/server/roadmap-service";
import { findProfile } from "@/lib/server/session";

/**
 * One roadmap (for ?pathId=, else the most recent), its progress, a summary of every path's roadmap,
 * the career paths to choose from, and whether it is out of date.
 */
export async function GET(request: Request) {
  const row = await findProfile();
  if (!row) return NextResponse.json({ result: null, progress: null, paths: [], roadmaps: [], stale: false, mode: aiMode() });
  const wanted = new URL(request.url).searchParams.get("pathId");
  const [careers, roadmaps] = await Promise.all([latestCareers(row.id), roadmapsByPath(row.id)]);
  const paths = careers?.careers.paths.map((p) => ({ id: p.id, title: p.title, readiness: p.readiness })) ?? [];
  const current = new Set(paths.map((p) => p.id));
  const listed = roadmaps.filter((r) => current.has(r.pathId) || r === roadmaps[0]);
  const result = wanted ? (listed.find((r) => r.pathId === wanted) ?? null) : (listed[0] ?? null);
  return NextResponse.json({
    result,
    progress: roadmapProgress(row, result),
    paths,
    roadmaps: roadmapSummaries(row, listed),
    stale: !!result && (!!result.withdrawn || !careers || result.careersCreatedAt !== careers.createdAt),
    withdrawn: result?.withdrawn ?? null,
    mode: aiMode(),
  });
}

/** Make a roadmap. Body: { pathId, hoursPerWeek, force? }. */
export async function POST(request: Request) {
  const row = await findProfile();
  if (!row) return jsonError(409, "Please tell us what you've done first.");
  const parsed = roadmapRequestSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return jsonError(400, "Pick a career path and how much time you have each week.");
  try {
    const result = await runRoadmap(row, parsed.data);
    return NextResponse.json({ result, progress: roadmapProgress(row, result), stale: false, mode: result.mode });
  } catch (error) {
    if (error instanceof AiError) return jsonError(error.status, error.userMessage);
    console.error("[roadmap] unexpected", error);
    return jsonError(500, "Something went wrong. Please try again.");
  }
}

export const maxDuration = 300;
