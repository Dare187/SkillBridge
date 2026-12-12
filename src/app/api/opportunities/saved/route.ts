import { NextResponse } from "next/server";
import { z } from "zod";
import { jsonError } from "@/lib/server/http";
import { setSaved } from "@/lib/server/opportunities-service";
import { findProfile } from "@/lib/server/session";

const body = z.object({ id: z.string().min(1).max(80), saved: z.boolean() });

/** Save or unsave a listing. Body: { id, saved }. */
export async function PUT(request: Request) {
  const row = await findProfile();
  if (!row) return jsonError(409, "Please tell us what you've done first.");
  const parsed = body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return jsonError(400, "That couldn't be saved.");
  try {
    return NextResponse.json({ saved: await setSaved(row, parsed.data.id, parsed.data.saved) });
  } catch {
    return jsonError(404, "That listing wasn't found.");
  }
}
