import "server-only";
import { tokenKeyConfigured } from "./crypto";
import { github } from "./github.service";
import { platformCatalog } from "./platforms";
import type { OAuthIntegration } from "./service";
import { platformIds, type PlatformId, type PlatformInfo } from "./types";
import { youtube } from "./youtube.service";

/** OAuth integrations that are actually implemented. Other platforms have none, by design. */
export const integrations: Partial<Record<PlatformId, OAuthIntegration>> = { github, youtube };

export const isPlatformId = (v: string): v is PlatformId => (platformIds as readonly string[]).includes(v);

/** Public base URL for OAuth redirects. Never derived from request headers in production. */
export function baseUrl(): string | null {
  const configured = process.env.SKILLBRIDGE_BASE_URL?.trim().replace(/\/$/, "");
  if (configured) {
    try {
      const u = new URL(configured);
      if (u.protocol === "https:" || (u.protocol === "http:" && /^(localhost|127\.0\.0\.1)$/.test(u.hostname))) return u.origin;
    } catch {
      /* fall through */
    }
    return null;
  }
  return process.env.NODE_ENV === "production" ? null : "http://localhost:3000";
}

/** The one redirect URI registered for each platform. Fixed, never taken from the request. */
export const redirectUri = (platform: PlatformId) => `${baseUrl()}/api/connect/${platform}/callback`;

export function platformInfo(id: PlatformId): PlatformInfo {
  const { baseStatus, ...rest } = platformCatalog[id];
  const integration = integrations[id];
  let status = baseStatus;
  if (baseStatus === "available" && (!integration?.configured() || !tokenKeyConfigured() || !baseUrl())) status = "not_configured";
  return { ...rest, status };
}

export const allPlatforms = () => platformIds.map(platformInfo);
