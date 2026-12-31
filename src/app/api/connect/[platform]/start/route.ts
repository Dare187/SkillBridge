import { NextResponse } from "next/server";
import { canShareEvidence } from "@/lib/about/schema";
import { IntegrationError, logIntegrationError } from "@/lib/integrations/http";
import { isPlatformId, platformInfo } from "@/lib/integrations/registry";
import { beginConnection } from "@/lib/server/connections";
import { backToConnect } from "@/lib/server/connect-redirect";
import { profileAbout } from "@/lib/server/profile-view";
import { getOrCreateProfile } from "@/lib/server/session";

/**
 * Start connecting an account. POST (from a form) so other sites can't start a flow for someone:
 * the SameSite=Lax profile cookie isn't sent on cross-site POSTs.
 */
export async function POST(_request: Request, { params }: { params: Promise<{ platform: string }> }) {
  const { platform } = await params;
  if (!isPlatformId(platform)) return NextResponse.json({ error: { message: "Unknown platform." } }, { status: 404 });
  if (platformInfo(platform).status !== "available") return backToConnect({ connect_error: "not_available", platform });

  const profile = await getOrCreateProfile();
  const about = profileAbout(profile);
  // The demo person is fictional: a real account must never be mixed into their sample data.
  if (about.demo) return backToConnect({ connect_error: "demo", platform });
  if (!canShareEvidence(about)) return backToConnect({ connect_error: "guardian", platform });

  try {
    return NextResponse.redirect(await beginConnection(profile.id, platform), 303);
  } catch (error) {
    logIntegrationError(platform, error);
    return backToConnect({ connect_error: error instanceof IntegrationError ? error.code : "failed", platform });
  }
}
