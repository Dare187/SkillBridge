import { NextResponse } from "next/server";
import { manualSkillId, skillReviewActionSchema } from "@/lib/skills/schema";
import { jsonError, readJson } from "@/lib/server/http";
import { findProfile, updateProfile } from "@/lib/server/session";
import { latestSkillAnalysis, skillReview } from "@/lib/server/skills-service";

/** Record the person's decision on one discovered skill: confirm, edit, remove, reset, or add evidence. */
export async function PUT(request: Request) {
  const { data, error } = await readJson(request, skillReviewActionSchema);
  if (error) return error;

  const row = await findProfile();
  if (!row) return jsonError(409, "There are no skills to review yet.");
  const analysis = await latestSkillAnalysis(row.id);
  const review = { ...skillReview(row) };

  if (data.action === "add") {
    const id = manualSkillId(data.name);
    if (analysis?.analysis.skills.some((s) => s.name.toLowerCase() === data.name.toLowerCase()) || review[id]?.status === "confirmed") {
      return jsonError(409, "You already have that skill in your list.");
    }
    if (Object.values(review).filter((d) => d.manual).length >= 20) return jsonError(409, "You can add up to 20 skills yourself.");
    review[id] = { status: "confirmed", name: data.name, explanation: data.explanation, manual: { category: data.category, createdAt: new Date().toISOString() } };
    await updateProfile(row.id, { skillReview: review });
    return NextResponse.json({ review });
  }

  const known = analysis?.analysis.skills.some((s) => s.id === data.skillId) || !!review[data.skillId]?.manual;
  if (!known) return jsonError(404, "That skill wasn't found.");

  if (data.action === "reset") {
    // Reset undoes the person's decision (and deletes a skill they added themselves).
    delete review[data.skillId];
  }
  else if (data.action === "evidence") {
    // Backing a skill up with your own example also keeps it in your profile.
    const current = review[data.skillId];
    review[data.skillId] = { ...current, status: current?.status === "removed" ? "confirmed" : (current?.status ?? "confirmed"), addedEvidence: data.texts.length ? data.texts : undefined };
  }
  else if (data.action === "edit") review[data.skillId] = { ...review[data.skillId], status: "confirmed", name: data.name, explanation: data.explanation };
  else if (data.action === "remove" && review[data.skillId]?.manual) delete review[data.skillId];
  else review[data.skillId] = { ...review[data.skillId], status: data.action === "confirm" ? "confirmed" : "removed" };

  await updateProfile(row.id, { skillReview: review });
  return NextResponse.json({ review });
}
