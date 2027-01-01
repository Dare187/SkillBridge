import { NextResponse } from "next/server";
import { aiMode, AiError } from "@/lib/ai/client";
import { discoveryReadiness } from "@/lib/discovery/readiness";
import { jsonError } from "@/lib/server/http";
import { profileAbout } from "@/lib/server/profile-view";
import { findProfile } from "@/lib/server/session";
import { discoveryInput, inputHash, latestSkillAnalysis, runSkillAnalysis, skillReview, skillsEngine } from "@/lib/server/skills-service";

/** The latest saved skills analysis, the person's review decisions, and whether it is out of date. */
export async function GET() {
  const row = await findProfile();
  if (!row) return NextResponse.json({ result: null, review: {}, stale: false, ready: false, mode: aiMode(), cloudflare: false });
  const input = await discoveryInput(row);
  const result = await latestSkillAnalysis(row.id);
  return NextResponse.json({
    result,
    review: skillReview(row),
    stale: !!result && result.inputHash !== inputHash(input),
    ready: discoveryReadiness(input.experience, input.activities, profileAbout(row)).ready,
    mode: result?.mode ?? aiMode(),
    cloudflare: skillsEngine(profileAbout(row)) === "cloudflare",
  });
}

/** Run the analysis. Body: { force?: boolean, ai?: boolean }: force re-runs even if nothing changed; ai: false keeps to the rules. */
export async function POST(request: Request) {
  const row = await findProfile();
  if (!row) return jsonError(409, "Please tell us what you've done first.");

  const body = (await request.json().catch(() => ({}))) as { force?: unknown; ai?: unknown };
  try {
    const result = await runSkillAnalysis(row, { force: body.force === true, ai: body.ai !== false });
    return NextResponse.json({ result, review: skillReview(row), stale: false, ready: true, mode: result.mode, cloudflare: skillsEngine(profileAbout(row)) === "cloudflare" });
  } catch (error) {
    if (error instanceof AiError) return jsonError(error.status, error.userMessage);
    console.error("[skills] unexpected", error);
    return jsonError(500, "Something went wrong during the analysis. Please try again.");
  }
}

// AI analysis can take a while.
export const maxDuration = 300;
