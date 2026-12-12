import { NextResponse } from "next/server";
import { allPlatforms } from "@/lib/integrations/registry";
import { connectionViews } from "@/lib/server/connections";
import { findProfile } from "@/lib/server/session";

/** Platforms with their honest status, and this person's connections (never tokens). */
export async function GET() {
  const profile = await findProfile();
  return NextResponse.json({ platforms: allPlatforms(), connections: profile ? await connectionViews(profile.id) : [] });
}
