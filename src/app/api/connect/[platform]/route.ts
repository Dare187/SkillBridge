import { NextResponse } from "next/server";
import { isPlatformId } from "@/lib/integrations/registry";
import { connectionViews, disconnect } from "@/lib/server/connections";
import { jsonError } from "@/lib/server/http";
import { findProfile } from "@/lib/server/session";

/** Disconnect: revoke access at the platform and delete the tokens and all imported data. */
export async function DELETE(_request: Request, { params }: { params: Promise<{ platform: string }> }) {
  const { platform } = await params;
  const profile = await findProfile();
  if (!isPlatformId(platform) || !profile) return jsonError(404, "That account isn't connected.");
  const { revoked } = await disconnect(profile.id, platform);
  return NextResponse.json({ revoked, connections: await connectionViews(profile.id) });
}
