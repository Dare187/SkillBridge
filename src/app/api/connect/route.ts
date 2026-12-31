import { NextResponse } from "next/server";
import { allPlatforms } from "@/lib/integrations/registry";
import { otherPlatforms } from "@/lib/integrations/platforms";
import { connectionViews } from "@/lib/server/connections";
import { profileAbout } from "@/lib/server/profile-view";
import { findProfile } from "@/lib/server/session";

/**
 * Platforms with their honest status, platforms that can only be added as links (and why), and this
 * person's connections (never tokens). `demo` is true on the fictional demo profile, where connecting is off.
 */
export async function GET() {
  const profile = await findProfile();
  return NextResponse.json({
    platforms: allPlatforms(),
    otherPlatforms,
    demo: profile ? profileAbout(profile).demo === true : false,
    connections: profile ? await connectionViews(profile.id) : [],
  });
}
