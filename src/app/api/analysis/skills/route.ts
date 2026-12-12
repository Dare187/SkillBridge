import { NextResponse } from "next/server";
import { aiMode, AiError } from "@/lib/ai/client";
import { jsonError } from "@/lib/server/http";
import { profileView } from "@/lib/server/profile-view";
import { findProfile } from "@/lib/server/session";
import { experienceHash, latestSkillAnalysis, runSkillAnalysis } from "@/lib/server/skills-service";

/** The latest saved skills analysis, plus whether it is out of date with the person's experience. */
export async function GET() {
  const row = await findProfile();
  if (!row) return NextResponse.json({ result: null, stale: false, mode: aiMode() });
  const { experience, readiness } = profileView(row);
  const result = latestSkillAnalysis(row.id);
  return NextResponse.json({
    result,
    stale: !!result && result.inputHash !== experienceHash(experience),
    ready: readiness.ready,
    mode: aiMode(),
  });
}

/** Run the analysis. Body: { force?: boolean } to re-run even if nothing changed. */
export async function POST(request: Request) {
  const row = await findProfile();
  if (!row) return jsonError(409, "Please add your experience first.");

  const body = (await request.json().catch(() => ({}))) as { force?: unknown };
  const { experience } = profileView(row);

  try {
    const result = await runSkillAnalysis(row.id, experience, { force: body.force === true });
    return NextResponse.json({ result, stale: false, ready: true, mode: result.mode });
  } catch (error) {
    if (error instanceof AiError) return jsonError(error.status, error.userMessage);
    console.error("[skills] unexpected", error);
    return jsonError(500, "Something went wrong during the analysis. Please try again.");
  }
}

// AI analysis can take a while.
export const maxDuration = 300;
