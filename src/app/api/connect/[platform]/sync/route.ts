import { NextResponse } from "next/server";
import { IntegrationError } from "@/lib/integrations/http";
import { isPlatformId } from "@/lib/integrations/registry";
import { connectionViews, importConnection } from "@/lib/server/connections";
import { jsonError } from "@/lib/server/http";
import { findProfile } from "@/lib/server/session";

/** Re-import from a connected account (e.g. after adding new repositories or videos). */
export async function POST(_request: Request, { params }: { params: Promise<{ platform: string }> }) {
  const { platform } = await params;
  const profile = await findProfile();
  if (!isPlatformId(platform) || !profile) return jsonError(404, "That account isn't connected.");
  try {
    await importConnection(profile.id, platform);
  } catch (error) {
    const ie = error instanceof IntegrationError ? error : new IntegrationError("failed", "sync");
    return jsonError(ie.code === "rate_limited" ? 429 : ie.code === "revoked" ? 401 : 502, ie.userMessage);
  }
  return NextResponse.json({ connections: await connectionViews(profile.id) });
}
