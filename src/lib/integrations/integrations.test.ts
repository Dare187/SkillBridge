import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { decrypt, encrypt } from "./crypto";
import { github } from "./github.service";
import { IntegrationError, logIntegrationError } from "./http";
import { youtube, YOUTUBE_SCOPE } from "./youtube.service";

const json = (body: unknown, init: ResponseInit = {}) =>
  new Response(JSON.stringify(body), { status: 200, headers: { "content-type": "application/json", ...(init.headers ?? {}) }, ...init });

let calls: string[] = [];
function stubFetch(handler: (url: string, init?: RequestInit) => Response | Promise<Response>) {
  calls = [];
  vi.stubGlobal("fetch", async (url: string, init?: RequestInit) => {
    calls.push(`${init?.method ?? "GET"} ${url}`);
    return handler(url, init);
  });
}

beforeEach(() => {
  vi.stubEnv("SKILLBRIDGE_TOKEN_KEY", Buffer.alloc(32, 7).toString("base64"));
  vi.stubEnv("GITHUB_CLIENT_ID", "gh-id");
  vi.stubEnv("GITHUB_CLIENT_SECRET", "gh-secret");
  vi.stubEnv("GOOGLE_CLIENT_ID", "g-id");
  vi.stubEnv("GOOGLE_CLIENT_SECRET", "g-secret");
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("token encryption", () => {
  it("round-trips and detects tampering", () => {
    const enc = encrypt("gho_secret");
    expect(enc).not.toContain("gho_secret");
    expect(decrypt(enc)).toBe("gho_secret");
    const parts = enc.split(".");
    parts[3] = Buffer.from("tampered").toString("base64url");
    expect(() => decrypt(parts.join("."))).toThrow();
  });
  it("refuses to work without a key", () => {
    vi.stubEnv("SKILLBRIDGE_TOKEN_KEY", "");
    expect(() => encrypt("x")).toThrow(/not configured/);
  });
});

describe("log redaction", () => {
  it("never logs tokens", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    logIntegrationError("github", new Error("failed with access_token=gho_abc and Bearer gho_xyz"));
    expect(warn.mock.calls[0][0]).not.toMatch(/gho_/);
    warn.mockRestore();
  });
});

describe("GitHub service", () => {
  it("asks for no scopes and uses PKCE", () => {
    const url = new URL(github.authorizeUrl({ state: "s", redirectUri: "https://app/cb", codeChallenge: "c" }));
    expect(url.searchParams.has("scope")).toBe(false);
    expect(url.searchParams.get("code_challenge_method")).toBe("S256");
    expect(url.searchParams.get("state")).toBe("s");
  });

  it("maps a token error returned with HTTP 200", async () => {
    stubFetch(() => json({ error: "bad_verification_code" }));
    await expect(github.exchangeCode({ code: "x", redirectUri: "r", codeVerifier: "v" })).rejects.toMatchObject({ code: "failed" });
  });

  it("imports only skill-relevant fields, skips forks and paginates", async () => {
    const page1 = Array.from({ length: 100 }, (_, i) => ({ name: `fork${i}`, full_name: `ada/fork${i}`, html_url: "", description: null, fork: true, archived: false, pushed_at: null }));
    stubFetch((url) => {
      if (url.endsWith("/user")) return json({ id: 1, login: "ada", name: "Ada", html_url: "https://github.com/ada", bio: null, followers: 999 });
      if (url.includes("/repos?") && url.includes("&page=1")) return json(page1, { headers: { link: '<https://api.github.com/x?page=2>; rel="next"' } });
      if (url.includes("/repos?") && url.includes("&page=2"))
        return json([{ name: "shop", full_name: "ada/shop", html_url: "https://github.com/ada/shop", description: "Online store", fork: false, archived: false, pushed_at: "2026", stargazers_count: 500 }]);
      if (url.endsWith("/languages")) return json({ TypeScript: 900, CSS: 100 });
      if (url.endsWith("/readme")) return new Response("# Shop\nBuilt with Next.js", { status: 200 });
      if (url.includes("/commits")) return json([{}], { headers: { link: '<https://api.github.com/x?page=37>; rel="last"' } });
      return new Response("nope", { status: 404 });
    });
    const { externalId, data } = await github.importData("token");
    expect(externalId).toBe("1");
    expect(data.items).toHaveLength(1);
    expect(data.items[0].text).toContain("Languages: TypeScript, CSS.");
    expect(data.items[0].text).toContain("Commits by this person: 37.");
    expect(data.items[0].text).toContain("README excerpt: # Shop Built with Next.js");
    expect(JSON.stringify(data)).not.toMatch(/500|999|star|follower/i);
  });

  it("reports a revoked token and a rate limit", async () => {
    stubFetch(() => new Response("", { status: 401 }));
    await expect(github.importData("t")).rejects.toMatchObject({ code: "revoked" });
    stubFetch(() => new Response("", { status: 403, headers: { "x-ratelimit-remaining": "0", "x-ratelimit-reset": "1900000000" } }));
    await expect(github.importData("t")).rejects.toMatchObject({ code: "rate_limited" });
  });

  it("notes when there are no public repositories", async () => {
    stubFetch((url) => (url.endsWith("/user") ? json({ id: 1, login: "ada", name: null, html_url: "u", bio: null }) : json([])));
    const { data } = await github.importData("t");
    expect(data.notes).toEqual(["This GitHub account has no public repositories yet."]);
  });

  it("revokes the grant with the app's credentials", async () => {
    stubFetch(() => new Response(null, { status: 204 }));
    await github.revoke({ accessToken: "t", refreshToken: null });
    expect(calls).toEqual(["DELETE https://api.github.com/applications/gh-id/grant"]);
  });
});

describe("YouTube service", () => {
  it("requests only the read-only scope, offline access and PKCE", () => {
    const url = new URL(youtube.authorizeUrl({ state: "s", redirectUri: "https://app/cb", codeChallenge: "c" }));
    expect(url.searchParams.get("scope")).toBe(YOUTUBE_SCOPE);
    expect(url.searchParams.get("access_type")).toBe("offline");
    expect(url.searchParams.get("code_challenge")).toBe("c");
  });

  it("reports an unticked permission as a missing permission", async () => {
    stubFetch(() => json({ access_token: "a", expires_in: 3600, scope: "openid" }));
    await expect(youtube.exchangeCode({ code: "x", redirectUri: "r", codeVerifier: "v" })).rejects.toMatchObject({ code: "missing_permission" });
  });

  it("keeps the refresh token when refreshing", async () => {
    stubFetch(() => json({ access_token: "new", expires_in: 3600, scope: YOUTUBE_SCOPE }));
    const t = await youtube.refresh!("r1");
    expect(t).toMatchObject({ accessToken: "new", refreshToken: "r1" });
  });

  it("never requests statistics and handles a missing channel", async () => {
    stubFetch(() => json({ items: [] }));
    const { data } = await youtube.importData("t");
    expect(calls[0]).toContain("part=snippet,contentDetails");
    expect(calls[0]).not.toContain("statistics");
    expect(data.notes).toEqual(["This Google account has no YouTube channel."]);
  });

  it("imports video titles and descriptions across pages", async () => {
    stubFetch((url) => {
      if (url.includes("/channels")) return json({ items: [{ id: "UC1", snippet: { title: "Ada Cooks", customUrl: "@adacooks" }, contentDetails: { relatedPlaylists: { uploads: "UU1" } } }] });
      if (!url.includes("pageToken")) return json({ nextPageToken: "p2", items: [{ snippet: { title: "Jollof rice", description: "Step by step", resourceId: { videoId: "v1" } } }] });
      return json({ items: [{ snippet: { title: "Private video", resourceId: { videoId: "v2" } } }, { snippet: { title: "Puff puff", resourceId: { videoId: "v3" } } }] });
    });
    const { data } = await youtube.importData("t");
    expect(data.profile.url).toBe("https://www.youtube.com/@adacooks");
    expect(data.items.map((i) => i.title)).toEqual(["Jollof rice", "Puff puff"]);
  });

  it("maps quota errors to rate limited", async () => {
    stubFetch(() => json({ error: { errors: [{ reason: "quotaExceeded" }] } }, { status: 403 }));
    const err = await youtube.importData("t").catch((e) => e);
    expect(err).toBeInstanceOf(IntegrationError);
    expect(err.code).toBe("rate_limited");
  });
});

describe("connectable platforms", () => {
  it("offers only platforms SkillBridge can connect to directly", async () => {
    const { platformIds } = await import("./types");
    expect([...platformIds]).toEqual(["github", "youtube"]);
  });

  it("lets people add the other platforms as public links instead", async () => {
    const { validatePublicLink } = await import("@/lib/connect/links");
    expect(validatePublicLink("instagram", "instagram.com/my-shop")).toEqual({ url: "https://instagram.com/my-shop" });
    expect(validatePublicLink("tiktok", "https://www.tiktok.com/@me")).toHaveProperty("url");
    expect(validatePublicLink("facebook", "https://example.com/page")).toHaveProperty("error");
  });
});
