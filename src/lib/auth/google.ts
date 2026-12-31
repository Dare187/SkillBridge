import "server-only";
import { createHash } from "node:crypto";
import { apiFetch, endpoint } from "@/lib/integrations/http";
import { randomToken } from "@/lib/integrations/crypto";
import { baseUrl } from "@/lib/integrations/registry";

/**
 * "Continue with Google" sign-in (OpenID Connect, scopes: openid email profile; no other Google data).
 * Uses the same Google OAuth client as the YouTube connection (GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET);
 * its redirect URI list must include `${SKILLBRIDGE_BASE_URL}/api/auth/google/callback`.
 */
const AUTHORIZE = "https://accounts.google.com/o/oauth2/v2/auth";
const TOKEN = "https://oauth2.googleapis.com/token";
const USERINFO = "https://openidconnect.googleapis.com/v1/userinfo";

const clientId = () => process.env.GOOGLE_CLIENT_ID?.trim() ?? "";
const clientSecret = () => process.env.GOOGLE_CLIENT_SECRET?.trim() ?? "";

export const googleSignInEnabled = () => !!clientId() && !!clientSecret() && !!baseUrl();
export const googleRedirectUri = () => `${baseUrl()}/api/auth/google/callback`;

/** Short-lived state kept in an httpOnly cookie between leaving for Google and coming back. */
export type GooglePending = { state: string; verifier: string; next: string };

export function startGoogleSignIn(next: string): { url: string; pending: GooglePending } {
  const state = randomToken(24);
  const verifier = randomToken(48);
  const challenge = createHash("sha256").update(verifier).digest("base64url");
  const url = new URL(endpoint(AUTHORIZE));
  url.search = new URLSearchParams({
    client_id: clientId(),
    redirect_uri: googleRedirectUri(),
    response_type: "code",
    scope: "openid email profile",
    prompt: "select_account",
    state,
    code_challenge: challenge,
    code_challenge_method: "S256",
  }).toString();
  return { url: url.toString(), pending: { state, verifier, next } };
}

export const encodePending = (p: GooglePending) => Buffer.from(JSON.stringify(p)).toString("base64url");
export function decodePending(raw: string | undefined): GooglePending | null {
  if (!raw) return null;
  try {
    const p = JSON.parse(Buffer.from(raw, "base64url").toString("utf8"));
    return typeof p?.state === "string" && typeof p?.verifier === "string" && typeof p?.next === "string" ? p : null;
  } catch {
    return null;
  }
}

export type GoogleIdentity = { sub: string; email: string; emailVerified: boolean; name: string | null };

/** Swap the code for a token, then read who signed in. Throws on any failure. */
export async function finishGoogleSignIn(code: string, verifier: string): Promise<GoogleIdentity> {
  const res = await apiFetch(TOKEN, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" },
    body: new URLSearchParams({
      client_id: clientId(),
      client_secret: clientSecret(),
      code,
      code_verifier: verifier,
      grant_type: "authorization_code",
      redirect_uri: googleRedirectUri(),
    }),
  });
  const token = (await res.json().catch(() => null)) as { access_token?: string } | null;
  if (!res.ok || typeof token?.access_token !== "string") throw new Error(`google token: ${res.status}`);

  const info = await apiFetch(USERINFO, { headers: { Authorization: `Bearer ${token.access_token}`, Accept: "application/json" } });
  const body = (await info.json().catch(() => null)) as { sub?: string; email?: string; email_verified?: boolean; name?: string } | null;
  if (!info.ok || typeof body?.sub !== "string" || typeof body.email !== "string") throw new Error(`google userinfo: ${info.status}`);
  return { sub: body.sub, email: body.email, emailVerified: body.email_verified === true, name: typeof body.name === "string" ? body.name : null };
}
