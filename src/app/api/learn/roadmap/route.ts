import { NextResponse } from "next/server";
import { trackRequestSchema } from "@/lib/learn/schema";
import { jsonError, readJson } from "@/lib/server/http";
import { careerMatch, chooseTrack, LearnError, learnRoadmap, trackCards } from "@/lib/server/learn-service";
import { findProfile, getOrCreateProfile } from "@/lib/server/session";

/** The person's roadmap and every skill set to choose from. ?path=<career id> also finds the one for that career. */
export async function GET(request: Request) {
  const row = await findProfile();
  const [tracks, career] = await Promise.all([trackCards(row), careerMatch(row, new URL(request.url).searchParams.get("path"))]);
  return NextResponse.json({ roadmap: learnRoadmap(row), tracks, career });
}

/** Choose a skill set or change the daily time. Body: { trackId, minutesPerDay }. */
export async function POST(request: Request) {
  const { data, error } = await readJson(request, trackRequestSchema);
  if (error) return error;
  try {
    const row = await getOrCreateProfile();
    await chooseTrack(row, data.trackId, data.minutesPerDay);
    return NextResponse.json({ roadmap: learnRoadmap((await findProfile()) ?? row) });
  } catch (e) {
    if (e instanceof LearnError) return jsonError(e.status, e.message);
    console.error("[learn roadmap] unexpected", e);
    return jsonError(500, "Something went wrong. Please try again.");
  }
}
