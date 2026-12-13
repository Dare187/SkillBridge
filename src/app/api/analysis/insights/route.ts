import { NextResponse } from "next/server";
import { aiMode, AiError } from "@/lib/ai/client";
import { jsonError } from "@/lib/server/http";
import { latestWithdrawal } from "@/lib/server/withdraw";
import { insightsHash, insightsInput, latestInsights, runInsights } from "@/lib/server/insights-service";
import { findProfile } from "@/lib/server/session";

/** The latest combined profile, whether it is out of date, and what is still missing. */
export async function GET() {
  const row = await findProfile();
  if (!row) return NextResponse.json({ result: null, stale: false, readiness: { ready: false, missing: ["skills", "preferences"] }, mode: aiMode() });
  const { input, readiness } = await insightsInput(row);
  const result = await latestInsights(row.id);
  return NextResponse.json({
    result,
    stale: !!result && (!input || result.inputHash !== insightsHash(input)),
    // Why there is no result: it was built on an account the person has since disconnected.
    withdrawn: result ? null : await latestWithdrawal(row.id, "insights"),
    readiness,
    mode: aiMode(),
  });
}

/** Build the combined profile. Body: { force?: boolean }. */
export async function POST(request: Request) {
  const row = await findProfile();
  if (!row) return jsonError(409, "Please tell us what you've done first.");
  const body = (await request.json().catch(() => ({}))) as { force?: unknown };
  try {
    const result = await runInsights(row, { force: body.force === true });
    return NextResponse.json({ result, stale: false, readiness: { ready: true, missing: [] }, mode: result.mode });
  } catch (error) {
    if (error instanceof AiError) return jsonError(error.status, error.userMessage);
    console.error("[insights] unexpected", error);
    return jsonError(500, "Something went wrong. Please try again.");
  }
}

export const maxDuration = 300;
