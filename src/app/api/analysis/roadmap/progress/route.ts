import { NextResponse } from "next/server";
import { AiError } from "@/lib/ai/client";
import { progressActionSchema } from "@/lib/roadmap/schema";
import { jsonError } from "@/lib/server/http";
import { setTaskDone } from "@/lib/server/roadmap-service";
import { findProfile } from "@/lib/server/session";

/** Tick or untick a roadmap task. Body: { roadmapId?, taskId, done }. */
export async function PUT(request: Request) {
  const row = await findProfile();
  if (!row) return jsonError(409, "Please tell us what you've done first.");
  const parsed = progressActionSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return jsonError(400, "That task couldn't be updated.");
  try {
    return NextResponse.json({ progress: await setTaskDone(row, parsed.data.taskId, parsed.data.done, parsed.data.roadmapId) });
  } catch (error) {
    if (error instanceof AiError) return jsonError(error.status, error.userMessage);
    console.error("[roadmap progress] unexpected", error);
    return jsonError(500, "Something went wrong. Please try again.");
  }
}
