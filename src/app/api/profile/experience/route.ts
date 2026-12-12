import { NextResponse } from "next/server";
import { experienceReadiness, experienceSchema } from "@/lib/experience/schema";
import { readJson } from "@/lib/server/http";
import { getOrCreateProfile, updateProfile } from "@/lib/server/session";

export async function PUT(request: Request) {
  const { data, error } = await readJson(request, experienceSchema);
  if (error) return error;

  const profile = await getOrCreateProfile();
  await updateProfile(profile.id, { experience: data });

  return NextResponse.json({ experience: data, storyReadiness: experienceReadiness(data) });
}
