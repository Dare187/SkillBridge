import { NextResponse } from "next/server";
import { skillReviewActionSchema } from "@/lib/skills/schema";
import { jsonError, readJson } from "@/lib/server/http";
import { findProfile, updateProfile } from "@/lib/server/session";
import { latestSkillAnalysis, skillReview } from "@/lib/server/skills-service";

/** Record the person's decision on one discovered skill: confirm, edit, remove, or reset. */
export async function PUT(request: Request) {
  const { data, error } = await readJson(request, skillReviewActionSchema);
  if (error) return error;

  const row = await findProfile();
  const analysis = row ? latestSkillAnalysis(row.id) : null;
  if (!row || !analysis) return jsonError(409, "There are no skills to review yet.");
  if (!analysis.analysis.skills.some((s) => s.id === data.skillId)) return jsonError(404, "That skill wasn't found.");

  const review = { ...skillReview(row) };
  if (data.action === "reset") delete review[data.skillId];
  else if (data.action === "edit") review[data.skillId] = { status: "confirmed", name: data.name, explanation: data.explanation };
  else review[data.skillId] = { ...review[data.skillId], status: data.action === "confirm" ? "confirmed" : "removed" };

  updateProfile(row.id, { skillReview: review });
  return NextResponse.json({ review });
}
