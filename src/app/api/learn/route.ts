import { NextResponse } from "next/server";
import { startSchema } from "@/lib/learn/schema";
import { jsonError, readJson } from "@/lib/server/http";
import { LearnError, learnCards, learnPath, startPath } from "@/lib/server/learn-service";
import { findProfile, getOrCreateProfile } from "@/lib/server/session";

/** All skill paths, or one of them with ?skill=. */
export async function GET(request: Request) {
  const skill = new URL(request.url).searchParams.get("skill");
  const row = await findProfile();
  if (!skill) return NextResponse.json({ paths: await learnCards(row) });
  const path = await learnPath(row, skill);
  return path ? NextResponse.json({ path }) : jsonError(404, "We don't have that skill yet.");
}

/** Start a path or change its daily time. Body: { skillId, minutesPerDay }. */
export async function POST(request: Request) {
  const { data, error } = await readJson(request, startSchema);
  if (error) return error;
  try {
    const row = await getOrCreateProfile();
    await startPath(row, data.skillId, data.minutesPerDay);
    return NextResponse.json({ path: await learnPath((await findProfile()) ?? row, data.skillId) });
  } catch (e) {
    if (e instanceof LearnError) return jsonError(e.status, e.message);
    console.error("[learn] unexpected", e);
    return jsonError(500, "Something went wrong. Please try again.");
  }
}
