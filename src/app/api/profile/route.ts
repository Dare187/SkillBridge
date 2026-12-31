import { NextResponse } from "next/server";
import { connectionRows, disconnect } from "@/lib/server/connections";
import { deleteOwnProfile, exitDemoProfile, findProfile } from "@/lib/server/session";
import { profileAbout, profileView } from "@/lib/server/profile-view";
import type { PlatformId } from "@/lib/integrations/types";

export async function GET() {
  const row = await findProfile();
  return NextResponse.json(await profileView(row ?? null));
}

/**
 * Delete everything: revoke and remove account connections, then delete the profile row, which
 * cascades to analyses and uploaded files. In the demo, this simply leaves the demo.
 */
export async function DELETE() {
  const row = await findProfile();
  if (!row) return NextResponse.json({ deleted: true });
  if (profileAbout(row).demo) {
    await exitDemoProfile();
    return NextResponse.json({ deleted: true, demo: true });
  }
  for (const c of await connectionRows(row.id)) await disconnect(row.id, c.platform as PlatformId);
  await deleteOwnProfile(row.id);
  return NextResponse.json({ deleted: true });
}
