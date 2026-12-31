import { NextResponse } from "next/server";
import { MAX_REQUESTS, skillRequestSchema } from "@/lib/learn/request";
import { jsonError, readJson } from "@/lib/server/http";
import { getOrCreateProfile } from "@/lib/server/session";
import { requestSkill } from "@/lib/server/skill-requests";

/** Ask for a skill that isn't on SkillBridge yet. Body: { skill }. */
export async function POST(request: Request) {
  const { data, error } = await readJson(request, skillRequestSchema);
  if (error) return error;
  const row = await getOrCreateProfile();
  if (!(await requestSkill(row.id, data.skill))) return jsonError(429, `You've asked for ${MAX_REQUESTS} skills already. Thank you, we have them all.`);
  return NextResponse.json({ skill: data.skill });
}
