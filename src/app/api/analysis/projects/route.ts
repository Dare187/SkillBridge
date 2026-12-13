import { NextResponse } from "next/server";
import { z } from "zod";
import { canShareEvidence } from "@/lib/about/schema";
import { aiMode, AiError } from "@/lib/ai/client";
import { jsonError } from "@/lib/server/http";
import { latestCareers } from "@/lib/server/careers-service";
import { profileAbout } from "@/lib/server/profile-view";
import { latestProjects, ProofError, proofFor, runProjects } from "@/lib/server/proof-service";
import { latestRoadmap } from "@/lib/server/roadmap-service";
import { findProfile } from "@/lib/server/session";

/** The latest projects, the person's proof for them, and the paths they could switch to. */
export async function GET() {
  const row = await findProfile();
  if (!row) return NextResponse.json({ result: null, proof: {}, paths: [], suggestedPathId: null, canShare: true, stale: false, mode: aiMode() });
  const [careers, result, roadmap] = await Promise.all([latestCareers(row.id), latestProjects(row.id), latestRoadmap(row.id)]);
  return NextResponse.json({
    result,
    proof: await proofFor(row, result),
    paths: careers?.careers.paths.map((p) => ({ id: p.id, title: p.title })) ?? [],
    suggestedPathId: roadmap?.pathId ?? careers?.careers.paths[0]?.id ?? null,
    canShare: canShareEvidence(profileAbout(row)),
    stale: !!result && (!!result.withdrawn || !careers || result.careersCreatedAt !== careers.createdAt),
    withdrawn: result?.withdrawn ?? null,
    mode: aiMode(),
  });
}

const body = z.object({ pathId: z.string().max(80).optional(), force: z.boolean().optional() });

/** Suggest projects. Body: { pathId?, force? }. */
export async function POST(request: Request) {
  const row = await findProfile();
  if (!row) return jsonError(409, "Please tell us what you've done first.");
  const parsed = body.safeParse(await request.json().catch(() => ({})));
  if (!parsed.success) return jsonError(400, "Something about that request wasn't right.");
  try {
    const result = await runProjects(row, parsed.data);
    return NextResponse.json({ result, proof: await proofFor(row, result), stale: false, mode: result.mode });
  } catch (error) {
    if (error instanceof AiError) return jsonError(error.status, error.userMessage);
    if (error instanceof ProofError) return jsonError(error.status, error.message);
    console.error("[projects] unexpected", error);
    return jsonError(500, "Something went wrong. Please try again.");
  }
}

export const maxDuration = 300;
