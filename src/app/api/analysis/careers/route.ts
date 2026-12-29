import { NextResponse } from "next/server";
import { aiMode, AiError } from "@/lib/ai/client";
import { jsonError } from "@/lib/server/http";
import { latestWithdrawal } from "@/lib/server/withdraw";
import { careersHash, careersInput, latestCareers, runCareers } from "@/lib/server/careers-service";
import { findProfile } from "@/lib/server/session";
import { latestSkillAnalysis, skillReview } from "@/lib/server/skills-service";
import { profileSkills } from "@/lib/skills/schema";

/** The strongest piece of evidence for each skill, so each path can show what supports it. */
async function skillEvidence(row: NonNullable<Awaited<ReturnType<typeof findProfile>>>) {
  const analysis = await latestSkillAnalysis(row.id);
  return Object.fromEntries(
    profileSkills(analysis?.analysis ?? null, skillReview(row))
      .filter((s) => s.evidence.length)
      .map((s) => [s.id, { label: s.evidence[0].label, quote: s.evidence[0].quote, kind: s.evidence[0].kind }]),
  );
}

/** The latest career paths, whether it is out of date, and what is still missing. */
export async function GET() {
  const row = await findProfile();
  if (!row) return NextResponse.json({ result: null, stale: false, readiness: { ready: false, missing: ["skills", "preferences"] }, mode: aiMode() });
  const { input, readiness } = await careersInput(row);
  const [result, evidence] = await Promise.all([latestCareers(row.id), skillEvidence(row)]);
  return NextResponse.json({
    result,
    evidence,
    stale: !!result && (!input || result.inputHash !== careersHash(input)),
    // Why there is no result: it was built on an account the person has since disconnected.
    withdrawn: result ? null : await latestWithdrawal(row.id, "careers"),
    readiness,
    mode: aiMode(),
  });
}

/** Suggest career paths. Body: { force?: boolean }. */
export async function POST(request: Request) {
  const row = await findProfile();
  if (!row) return jsonError(409, "Please tell us what you've done first.");
  const body = (await request.json().catch(() => ({}))) as { force?: unknown };
  try {
    const result = await runCareers(row, { force: body.force === true });
    return NextResponse.json({ result, evidence: await skillEvidence(row), stale: false, readiness: { ready: true, missing: [] }, mode: result.mode });
  } catch (error) {
    if (error instanceof AiError) return jsonError(error.status, error.userMessage);
    console.error("[careers] unexpected", error);
    return jsonError(500, "Something went wrong. Please try again.");
  }
}

export const maxDuration = 300;
