import { NextResponse } from "next/server";
import { stepProofSchema } from "@/lib/learn/schema";
import { jsonError, readJson } from "@/lib/server/http";
import { LearnError, learnPath, sendProof } from "@/lib/server/learn-service";
import { findProfile } from "@/lib/server/session";

/** Send in what you did for a step. Body: { skillId, stepId, answer, note, link? }. Opens the next step. */
export async function POST(request: Request) {
  const row = await findProfile();
  if (!row) return jsonError(409, "Start this skill first.");
  const { data, error } = await readJson(request, stepProofSchema);
  if (error) return error;
  try {
    const { why } = await sendProof(row, data);
    return NextResponse.json({ why, path: await learnPath(await findProfile(), data.skillId) });
  } catch (e) {
    if (e instanceof LearnError) return jsonError(e.status, e.message);
    console.error("[learn] unexpected", e);
    return jsonError(500, "Something went wrong. Please try again.");
  }
}
