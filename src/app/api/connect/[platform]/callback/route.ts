import { NextResponse } from "next/server";
import { IntegrationError, logIntegrationError } from "@/lib/integrations/http";
import { isPlatformId } from "@/lib/integrations/registry";
import { completeConnection } from "@/lib/server/connections";
import { backToConnect } from "@/lib/server/connect-redirect";
import { findProfile } from "@/lib/server/session";

/** The platform sends the person back here after they approve or decline. */
export async function GET(request: Request, { params }: { params: Promise<{ platform: string }> }) {
  const { platform } = await params;
  if (!isPlatformId(platform)) return NextResponse.json({ error: { message: "Unknown platform." } }, { status: 404 });

  const profile = await findProfile();
  if (!profile) return backToConnect({ connect_error: "invalid_state", platform });

  try {
    const { importError } = await completeConnection(profile.id, platform, new URL(request.url).searchParams);
    return backToConnect(importError ? { connected: platform, import_error: importError.code } : { connected: platform });
  } catch (error) {
    logIntegrationError(platform, error);
    return backToConnect({ connect_error: error instanceof IntegrationError ? error.code : "failed", platform });
  }
}
