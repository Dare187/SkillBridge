import { NextResponse } from "next/server";
import { activityAnswersSchema, questionForIssue } from "@/lib/activities/schema";
import { jsonError, readJson } from "@/lib/server/http";
import { getOrCreateProfile, updateProfile } from "@/lib/server/session";

export async function PUT(request: Request) {
  const { data, error } = await readJson(request, activityAnswersSchema);
  if (error) {
    // Say which question is the problem instead of a generic message.
    const body = (await error.clone().json().catch(() => null)) as { error?: { issues?: Array<{ path: string; message: string }> } } | null;
    const issue = body?.error?.issues?.[0];
    const where = issue ? questionForIssue(issue.path) : null;
    if (issue && where) return jsonError(error.status, `Please check ${where}. ${issue.message}.`, body!.error!.issues);
    return error;
  }
  const profile = await getOrCreateProfile();
  await updateProfile(profile.id, { activities: data });
  return NextResponse.json({ activities: data });
}
