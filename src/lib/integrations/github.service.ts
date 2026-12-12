import "server-only";
import { apiFetch, endpoint, IntegrationError } from "./http";
import type { OAuthIntegration, TokenSet } from "./service";
import type { ImportedData, ImportedItem } from "./types";

/**
 * GitHub via an OAuth app with **no scopes**, which grants read-only access to public information
 * (profile, public repositories). We read repository names, descriptions, languages, README excerpts
 * and how many commits the person authored. Stars, forks and followers are never read or used.
 */
const AUTHORIZE = "https://github.com/login/oauth/authorize";
const TOKEN = "https://github.com/login/oauth/access_token";
const API = "https://api.github.com";

const MAX_REPOS = 8;
const MAX_PAGES = 2;
const README_CHARS = 2000;

const clientId = () => process.env.GITHUB_CLIENT_ID?.trim() ?? "";
const clientSecret = () => process.env.GITHUB_CLIENT_SECRET?.trim() ?? "";

function headers(token: string, accept = "application/vnd.github+json") {
  return {
    Accept: accept,
    Authorization: `Bearer ${token}`,
    "X-GitHub-Api-Version": "2022-11-28",
    "User-Agent": "SkillBridge",
  };
}

/** Map GitHub API status codes to integration errors. */
async function check(res: Response, what: string): Promise<Response> {
  if (res.ok) return res;
  if (res.status === 401) throw new IntegrationError("revoked", `${what}: 401`);
  if (res.status === 429 || (res.status === 403 && res.headers.get("x-ratelimit-remaining") === "0")) {
    const reset = res.headers.get("x-ratelimit-reset");
    throw new IntegrationError("rate_limited", `${what}: rate limited`, reset ? new Date(Number(reset) * 1000).toISOString() : undefined);
  }
  if (res.status >= 500) throw new IntegrationError("unavailable", `${what}: ${res.status}`);
  throw new IntegrationError("failed", `${what}: ${res.status}`);
}

async function tokenRequest(params: Record<string, string>): Promise<TokenSet> {
  const res = await apiFetch(TOKEN, {
    method: "POST",
    headers: { Accept: "application/json", "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ client_id: clientId(), client_secret: clientSecret(), ...params }),
  });
  if (res.status >= 500) throw new IntegrationError("unavailable", `token: ${res.status}`);
  const body = (await res.json().catch(() => null)) as Record<string, unknown> | null;
  // GitHub reports OAuth errors with HTTP 200 and an `error` field.
  if (!res.ok || !body || typeof body.access_token !== "string") {
    const err = typeof body?.error === "string" ? body.error : `status ${res.status}`;
    throw new IntegrationError(err === "bad_refresh_token" ? "revoked" : "failed", `token: ${err}`);
  }
  const expiresIn = Number(body.expires_in);
  return {
    accessToken: body.access_token,
    refreshToken: typeof body.refresh_token === "string" ? body.refresh_token : null,
    expiresAt: Number.isFinite(expiresIn) && expiresIn > 0 ? new Date(Date.now() + expiresIn * 1000).toISOString() : null,
    scopes: typeof body.scope === "string" && body.scope ? body.scope.split(/[ ,]+/) : [],
  };
}

/** Number of pages in a paginated response, from the Link header. */
function lastPage(link: string | null): number | null {
  const m = link?.match(/[?&]page=(\d+)[^>]*>;\s*rel="last"/);
  return m ? Number(m[1]) : null;
}

type Repo = {
  name: string;
  full_name: string;
  html_url: string;
  description: string | null;
  fork: boolean;
  archived: boolean;
  pushed_at: string | null;
  topics?: string[];
};

export const github: OAuthIntegration = {
  id: "github",
  configured: () => !!clientId() && !!clientSecret(),

  authorizeUrl({ state, redirectUri, codeChallenge }) {
    const url = new URL(endpoint(AUTHORIZE));
    url.search = new URLSearchParams({
      client_id: clientId(),
      redirect_uri: redirectUri,
      state,
      // No `scope` parameter: read-only access to public information only.
      allow_signup: "true",
      code_challenge: codeChallenge,
      code_challenge_method: "S256",
    }).toString();
    return url.toString();
  },

  exchangeCode: ({ code, redirectUri, codeVerifier }) => tokenRequest({ code, redirect_uri: redirectUri, code_verifier: codeVerifier }),

  // Only used if the OAuth app has expiring tokens enabled; classic OAuth app tokens don't expire.
  refresh: (refreshToken) => tokenRequest({ grant_type: "refresh_token", refresh_token: refreshToken }),

  async importData(token) {
    const user = (await (await check(await apiFetch(`${API}/user`, { headers: headers(token) }), "user")).json()) as {
      id: number;
      login: string;
      name: string | null;
      html_url: string;
      bio: string | null;
    };

    const repos: Repo[] = [];
    for (let page = 1; page <= MAX_PAGES; page++) {
      const res = await check(
        await apiFetch(`${API}/users/${encodeURIComponent(user.login)}/repos?type=owner&sort=pushed&per_page=100&page=${page}`, {
          headers: headers(token),
        }),
        "repos",
      );
      const batch = (await res.json()) as Repo[];
      repos.push(...batch);
      if (batch.length < 100 || !res.headers.get("link")?.includes('rel="next"')) break;
    }

    const chosen = repos.filter((r) => !r.fork && !r.archived).slice(0, MAX_REPOS);
    const items: ImportedItem[] = [];
    const notes: string[] = [];

    for (const repo of chosen) {
      const base = `${API}/repos/${repo.full_name.split("/").map(encodeURIComponent).join("/")}`;
      // Each repo is fetched independently: one missing README or failed call doesn't drop the others.
      const [languages, readme, commits] = await Promise.all([
        apiFetch(`${base}/languages`, { headers: headers(token) })
          .then((r) => (r.ok ? (r.json() as Promise<Record<string, number>>) : {}))
          .catch(() => ({})),
        apiFetch(`${base}/readme`, { headers: headers(token, "application/vnd.github.raw+json") })
          .then((r) => (r.ok ? r.text() : ""))
          .catch(() => ""),
        apiFetch(`${base}/commits?author=${encodeURIComponent(user.login)}&per_page=1`, { headers: headers(token) })
          .then(async (r) => (r.ok ? (lastPage(r.headers.get("link")) ?? ((await r.json()) as unknown[]).length) : null))
          .catch(() => null),
      ]);

      const langs = Object.entries(languages as Record<string, number>)
        .sort((a, b) => b[1] - a[1])
        .map(([l]) => l)
        .slice(0, 6);
      const parts = [
        `Repository "${repo.name}".`,
        repo.description ? `Description: ${repo.description.trim()}` : null,
        langs.length ? `Languages: ${langs.join(", ")}.` : null,
        repo.topics?.length ? `Topics: ${repo.topics.slice(0, 8).join(", ")}.` : null,
        typeof commits === "number" && commits > 0 ? `Commits by this person: ${commits}.` : null,
        readme ? `README excerpt: ${readme.replace(/\s+/g, " ").trim().slice(0, README_CHARS)}` : null,
      ].filter(Boolean);
      items.push({ id: `repo:${repo.full_name}`, kind: "repository", title: repo.name, url: repo.html_url, text: parts.join("\n") });
    }

    if (repos.length === 0) notes.push("This GitHub account has no public repositories yet.");
    else if (chosen.length === 0) notes.push("Only forked or archived repositories were found, so none were used.");

    const data: ImportedData = {
      profile: { displayName: user.name ?? user.login, url: user.html_url, bio: user.bio?.trim() || null },
      items,
      notes,
    };
    return { externalId: String(user.id), data };
  },

  async revoke({ accessToken }) {
    // Deletes the authorisation (all tokens) for this OAuth app. Requires the app's own credentials.
    const res = await apiFetch(`${API}/applications/${encodeURIComponent(clientId())}/grant`, {
      method: "DELETE",
      headers: {
        Accept: "application/vnd.github+json",
        Authorization: `Basic ${Buffer.from(`${clientId()}:${clientSecret()}`).toString("base64")}`,
        "Content-Type": "application/json",
        "User-Agent": "SkillBridge",
      },
      body: JSON.stringify({ access_token: accessToken }),
    });
    // 404/422: already revoked or unknown token; nothing left to revoke.
    if (!res.ok && res.status !== 404 && res.status !== 422) throw new IntegrationError("unavailable", `revoke: ${res.status}`);
  },
};
