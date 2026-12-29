import "server-only";
import { apiFetch, endpoint, IntegrationError } from "./http";
import type { OAuthIntegration, TokenSet } from "./service";
import type { ImportedData, ImportedItem } from "./types";

/**
 * YouTube via Google OAuth with the read-only `youtube.readonly` scope. We read the channel's title and
 * description and the titles and descriptions of uploaded videos. View, like and subscriber counts are
 * never requested: YouTube's policies forbid turning them into scores, and they don't show skill.
 * YouTube API data must be refreshed or deleted within 30 days (retentionDays).
 */
const AUTHORIZE = "https://accounts.google.com/o/oauth2/v2/auth";
const TOKEN = "https://oauth2.googleapis.com/token";
const REVOKE = "https://oauth2.googleapis.com/revoke";
const API = "https://www.googleapis.com/youtube/v3";
export const YOUTUBE_SCOPE = "https://www.googleapis.com/auth/youtube.readonly";

const MAX_PAGES = 2;
const DESCRIPTION_CHARS = 600;

const clientId = () => process.env.GOOGLE_CLIENT_ID?.trim() ?? "";
const clientSecret = () => process.env.GOOGLE_CLIENT_SECRET?.trim() ?? "";

async function check(res: Response, what: string): Promise<Response> {
  if (res.ok) return res;
  if (res.status === 401) throw new IntegrationError("revoked", `${what}: 401`);
  if (res.status === 403 || res.status === 429) {
    const body = (await res.clone().json().catch(() => null)) as { error?: { errors?: Array<{ reason?: string }> } } | null;
    const reason = body?.error?.errors?.[0]?.reason ?? "";
    if (/quota|rateLimit/i.test(reason) || res.status === 429) throw new IntegrationError("rate_limited", `${what}: ${reason || res.status}`);
    if (/insufficientPermissions|forbidden/i.test(reason)) throw new IntegrationError("missing_permission", `${what}: ${reason}`);
  }
  if (res.status >= 500) throw new IntegrationError("unavailable", `${what}: ${res.status}`);
  throw new IntegrationError("failed", `${what}: ${res.status}`);
}

async function tokenRequest(params: Record<string, string>, previousRefresh?: string): Promise<TokenSet> {
  const res = await apiFetch(TOKEN, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" },
    body: new URLSearchParams({ client_id: clientId(), client_secret: clientSecret(), ...params }),
  });
  if (res.status >= 500) throw new IntegrationError("unavailable", `token: ${res.status}`);
  const body = (await res.json().catch(() => null)) as Record<string, unknown> | null;
  if (!res.ok || !body || typeof body.access_token !== "string") {
    const err = typeof body?.error === "string" ? body.error : `status ${res.status}`;
    throw new IntegrationError(err === "invalid_grant" ? "revoked" : "failed", `token: ${err}`);
  }
  const scopes = typeof body.scope === "string" ? body.scope.split(" ") : [];
  // The person can untick the permission on Google's screen; treat that as denied.
  // Google lets people untick a requested permission; without it we can't read the channel.
  if (!scopes.includes(YOUTUBE_SCOPE)) throw new IntegrationError("missing_permission", "youtube.readonly not granted");
  const expiresIn = Number(body.expires_in);
  return {
    accessToken: body.access_token,
    refreshToken: typeof body.refresh_token === "string" ? body.refresh_token : (previousRefresh ?? null),
    expiresAt: Number.isFinite(expiresIn) ? new Date(Date.now() + expiresIn * 1000).toISOString() : null,
    scopes,
  };
}

export const youtube: OAuthIntegration = {
  id: "youtube",
  retentionDays: 30,
  configured: () => !!clientId() && !!clientSecret(),

  authorizeUrl({ state, redirectUri, codeChallenge }) {
    const url = new URL(endpoint(AUTHORIZE));
    url.search = new URLSearchParams({
      client_id: clientId(),
      redirect_uri: redirectUri,
      response_type: "code",
      scope: YOUTUBE_SCOPE,
      access_type: "offline",
      prompt: "consent",
      include_granted_scopes: "false",
      state,
      code_challenge: codeChallenge,
      code_challenge_method: "S256",
    }).toString();
    return url.toString();
  },

  exchangeCode: ({ code, redirectUri, codeVerifier }) =>
    tokenRequest({ code, redirect_uri: redirectUri, grant_type: "authorization_code", code_verifier: codeVerifier }),

  refresh: (refreshToken) => tokenRequest({ grant_type: "refresh_token", refresh_token: refreshToken }, refreshToken),

  async importData(token) {
    const auth = { Authorization: `Bearer ${token}`, Accept: "application/json" };
    // part=snippet,contentDetails only: no `statistics`, so view/like/subscriber counts are never fetched.
    const channels = (await (await check(await apiFetch(`${API}/channels?part=snippet,contentDetails&mine=true`, { headers: auth }), "channels")).json()) as {
      items?: Array<{
        id: string;
        snippet: { title: string; description?: string; customUrl?: string };
        contentDetails?: { relatedPlaylists?: { uploads?: string } };
      }>;
    };
    const channel = channels.items?.[0];
    if (!channel) {
      return {
        externalId: "no-channel",
        data: { profile: { displayName: null, url: null, bio: null }, items: [], notes: ["This Google account has no YouTube channel."] },
      };
    }

    const items: ImportedItem[] = [];
    const uploads = channel.contentDetails?.relatedPlaylists?.uploads;
    let pageToken = "";
    for (let page = 0; uploads && page < MAX_PAGES; page++) {
      const res = await check(
        await apiFetch(
          `${API}/playlistItems?part=snippet&maxResults=50&playlistId=${encodeURIComponent(uploads)}${pageToken ? `&pageToken=${encodeURIComponent(pageToken)}` : ""}`,
          { headers: auth },
        ),
        "playlistItems",
      );
      const body = (await res.json()) as {
        nextPageToken?: string;
        items?: Array<{ snippet: { title: string; description?: string; resourceId?: { videoId?: string } } }>;
      };
      for (const v of body.items ?? []) {
        const videoId = v.snippet.resourceId?.videoId;
        if (!videoId || /^(private|deleted) video$/i.test(v.snippet.title)) continue;
        const description = v.snippet.description?.replace(/\s+/g, " ").trim().slice(0, DESCRIPTION_CHARS);
        items.push({
          id: `video:${videoId}`,
          kind: "video",
          title: v.snippet.title,
          url: `https://www.youtube.com/watch?v=${videoId}`,
          text: [`Video "${v.snippet.title}".`, description ? `Description: ${description}` : null].filter(Boolean).join("\n"),
        });
      }
      if (!body.nextPageToken) break;
      pageToken = body.nextPageToken;
    }

    const handle = channel.snippet.customUrl;
    const data: ImportedData = {
      profile: {
        displayName: channel.snippet.title,
        url: handle ? `https://www.youtube.com/${handle.startsWith("@") ? handle : `@${handle}`}` : `https://www.youtube.com/channel/${channel.id}`,
        bio: channel.snippet.description?.trim().slice(0, DESCRIPTION_CHARS) || null,
      },
      items,
      notes: items.length ? [] : ["This channel has no public videos yet."],
    };
    return { externalId: channel.id, data };
  },

  async revoke({ accessToken, refreshToken }) {
    const res = await apiFetch(REVOKE, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ token: refreshToken ?? accessToken }),
    });
    // 400 invalid_token: already revoked or expired.
    if (!res.ok && res.status !== 400) throw new IntegrationError("unavailable", `revoke: ${res.status}`);
  },
};
