import { NextResponse } from "next/server";
import { preferenceAnswersSchema, scorePreferences } from "@/lib/preferences/scoring";
import { readJson } from "@/lib/server/http";
import { getOrCreateProfile, updateProfile } from "@/lib/server/session";

export async function PUT(request: Request) {
  const { data, error } = await readJson(request, preferenceAnswersSchema);
  if (error) return error;

  const result = scorePreferences(data);
  const profile = await getOrCreateProfile();
  await updateProfile(profile.id, { preferenceAnswers: data, preferenceResult: result });

  return NextResponse.json({ answers: data, result });
}
