import { NextResponse } from "next/server";
import { aiMode, AiError } from "@/lib/ai/client";
import { roadmapRequestSchema } from "@/lib/roadmap/schema";
import { jsonError } from "@/lib/server/http";
import { latestCareers } from "@/lib/server/careers-service";
import { latestRoadmap, roadmapProgress, runRoadmap } from "@/lib/server/roadmap-service";
import { findProfile } from "@/lib/server/session";

/** The latest roadmap, its progress, the career paths to choose from, and whether it is out of date. */
export async function GET() {
  const row = await findProfile();
  if (!row) return NextResponse.json({ result: null, progress: null, paths: [], stale: false, mode: aiMode() });
  const [careers, result] = await Promise.all([latestCareers(row.id), latestRoadmap(row.id)]);
  const paths = careers?.careers.paths.map((p) => ({ id: p.id, title: p.title, readiness: p.readiness })) ?? [];
  return NextResponse.json({
    result,
    progress: roadmapProgress(row, result),
    paths,
    stale: !!result && (!careers || result.careersCreatedAt !== careers.createdAt),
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
    return NextResponse.json({ result, progress: roadmapProgress({ ...row, roadmapProgress: null }, result), stale: false, mode: result.mode });
  } catch (error) {
    if (error instanceof AiError) return jsonError(error.status, error.userMessage);
    console.error("[roadmap] unexpected", error);
    return jsonError(500, "Something went wrong. Please try again.");
  }
}

export const maxDuration = 300;
