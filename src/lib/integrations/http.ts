import "server-only";

export type IntegrationErrorCode =
  | "denied" // the person declined at the platform's consent screen
  | "missing_permission" // they approved, but unticked the (read-only) permission SkillBridge needs
  | "revoked" // the token no longer works (revoked or expired without refresh)
  | "rate_limited"
  | "unavailable" // the platform's API is down or the endpoint is gone
  | "invalid_state"
  | "failed";

const userMessages: Record<IntegrationErrorCode, string> = {
  denied: "Permission wasn't granted, so nothing was connected.",
  missing_permission: "The read-only permission SkillBridge needs wasn't ticked. Connect again and leave it ticked.",
  revoked: "Access to this account has ended. Please reconnect it.",
  rate_limited: "The platform is limiting requests right now. Please try again later.",
  unavailable: "The platform isn't responding right now. Please try again later.",
  invalid_state: "That connection attempt expired or didn't come from SkillBridge. Please try again.",
  failed: "We couldn't connect that account. Please try again.",
};

export class IntegrationError extends Error {
  constructor(
    public readonly code: IntegrationErrorCode,
    detail: string,
    public readonly retryAfter?: string,
  ) {
    super(detail);
  }
  get userMessage() {
    return userMessages[this.code];
  }
}

/** Log a technical error without tokens, codes or personal data. */
export function logIntegrationError(platform: string, error: unknown) {
  const code = error instanceof IntegrationError ? error.code : "failed";
  const detail = (error instanceof Error ? error.message : String(error))
    .replace(/(access_token|refresh_token|code|token|client_secret)=([^&\s]+)/gi, "$1=[redacted]")
    .replace(/Bearer\s+\S+/gi, "Bearer [redacted]")
    .slice(0, 200);
  console.warn(`[integrations:${platform}] ${code}: ${detail}`);
}

/**
 * In development and tests only, SKILLBRIDGE_INTEGRATION_MOCK_URL routes platform calls to a local
 * stand-in server (e.g. https://github.com/x → http://localhost:4020/github.com/x). Ignored in production.
 */
export function endpoint(url: string): string {
  const mock = process.env.SKILLBRIDGE_INTEGRATION_MOCK_URL;
  if (!mock || process.env.NODE_ENV === "production") return url;
  return `${mock.replace(/\/$/, "")}/${url.replace(/^https:\/\//, "")}`;
}

/** fetch with a timeout and platform-neutral error mapping for API (not OAuth) calls. */
export async function apiFetch(url: string, init: RequestInit & { timeoutMs?: number } = {}): Promise<Response> {
  let res: Response;
  try {
    res = await fetch(endpoint(url), { ...init, signal: AbortSignal.timeout(init.timeoutMs ?? 15_000), cache: "no-store" });
  } catch (error) {
    throw new IntegrationError("unavailable", `network: ${(error as Error).name}`);
  }
  return res;
}
