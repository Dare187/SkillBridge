/**
 * The account-connection routes end to end (start → platform consent → callback → sync → disconnect),
 * with GitHub and Google replaced by fakes. Covers successful connections, failed authorisation,
 * revoked access, missing permissions, disconnected accounts, the demo profile and other people's data.
 */
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

vi.stubEnv("PGLITE_DATA_DIR", "memory://");
vi.stubEnv("DATABASE_URL", "");
vi.stubEnv("SKILLBRIDGE_TOKEN_KEY", Buffer.alloc(32, 7).toString("base64"));
vi.stubEnv("GITHUB_CLIENT_ID", "gh-id");
vi.stubEnv("GITHUB_CLIENT_SECRET", "gh-secret");
vi.stubEnv("GOOGLE_CLIENT_ID", "google-id");
vi.stubEnv("GOOGLE_CLIENT_SECRET", "google-secret");
vi.stubEnv("SKILLBRIDGE_BASE_URL", "https://skillbridge.example");

// Choose who is signed in.
let current: string | null = null;
vi.mock("@/lib/server/session", async () => {
  const { getDb, schema } = await import("@/lib/db");
  const { eq } = await import("drizzle-orm");
  const find = async () => (current ? ((await (await getDb()).select().from(schema.profiles).where(eq(schema.profiles.id, current)))[0] ?? null) : null);
  return { findProfile: find, getOrCreateProfile: async () => (await find())! };
});

const { getDb, schema } = await import("@/lib/db");
const { eq } = await import("drizzle-orm");
const { connectionEvidence } = await import("@/lib/server/connections");
const list = await import("./route");
const one = await import("./[platform]/route");
const start = await import("./[platform]/start/route");
const callback = await import("./[platform]/callback/route");
const sync = await import("./[platform]/sync/route");
const db = await getDb();

const ADA = "c0000000-0000-4000-8000-000000000001";
const BEN = "c0000000-0000-4000-8000-000000000002";
const DEMO = "c0000000-0000-4000-8000-000000000003";
const KID = "c0000000-0000-4000-8000-000000000004";
const now = new Date().toISOString();

const GH_TOKEN = "gho_SECRET_access_token";
const YT_TOKEN = "ya29.SECRET_access_token";
const YT_REFRESH = "1//SECRET_refresh_token";
const YT_SCOPE = "https://www.googleapis.com/auth/youtube.readonly";

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
const calls: string[] = [];

type Fakes = { ghToken?: Record<string, unknown>; ytToken?: Record<string, unknown>; api?: (url: string) => Response | null };
function platforms({ ghToken = { access_token: GH_TOKEN, scope: "" }, ytToken = { access_token: YT_TOKEN, refresh_token: YT_REFRESH, expires_in: 3600, scope: YT_SCOPE }, api }: Fakes = {}) {
  vi.stubGlobal("fetch", async (url: string) => {
    calls.push(url);
    const override = api?.(url);
    if (override) return override;
    if (url.includes("github.com/login/oauth/access_token")) return json(ghToken);
    if (url.endsWith("api.github.com/user")) return json({ id: 7, login: "ada", name: "Ada", html_url: "https://github.com/ada", bio: "I build shop tools." });
    if (url.includes("/users/ada/repos")) return json([{ name: "shop", full_name: "ada/shop", html_url: "https://github.com/ada/shop", description: "Stock tracker for my stall", fork: false, archived: false, pushed_at: now }]);
    if (url.includes("/repos/ada/shop/languages")) return json({ TypeScript: 100 });
    if (url.includes("/grant")) return new Response(null, { status: 204 });
    if (url.includes("oauth2.googleapis.com/token")) return json(ytToken);
    if (url.includes("oauth2.googleapis.com/revoke")) return new Response(null, { status: 200 });
    if (url.includes("/youtube/v3/channels")) return json({ items: [{ id: "UC1", snippet: { title: "Ada makes", description: "How-to videos", customUrl: "@adamakes" }, contentDetails: { relatedPlaylists: { uploads: "UU1" } } }] });
    if (url.includes("/youtube/v3/playlistItems")) return json({ items: [{ snippet: { title: "Pricing a stall", description: "How I price stock", resourceId: { videoId: "v1" } } }] });
    return json({}, 404);
  });
}

const ctx = (platform: string) => ({ params: Promise.resolve({ platform }) });
const post = (path: string) => new Request(`https://skillbridge.example${path}`, { method: "POST" });

/** Start a connection: returns the platform consent URL we were sent to. */
async function begin(platform: string) {
  const res = await start.POST(post(`/api/connect/${platform}/start`), ctx(platform));
  expect(res.status).toBe(303);
  return new URL(res.headers.get("location")!);
}
/** The platform sends the person back. Returns where SkillBridge redirects them. */
async function back(platform: string, query: Record<string, string>) {
  const res = await callback.GET(new Request(`https://skillbridge.example/api/connect/${platform}/callback?${new URLSearchParams(query)}`), ctx(platform));
  return new URL(res.headers.get("location")!).searchParams;
}
async function connect(platform: "github" | "youtube") {
  const consent = await begin(platform);
  return back(platform, { code: "auth-code", state: consent.searchParams.get("state")! });
}
const view = async () => (await list.GET()).json() as Promise<{ connections: Array<Record<string, unknown>>; otherPlatforms: Array<{ id: string; reason: string }>; demo: boolean }>;
const rows = (id: string) => db.select().from(schema.connections).where(eq(schema.connections.profileId, id));

beforeAll(async () => {
  await db.insert(schema.profiles).values([
    { id: ADA, createdAt: now, updatedAt: now, about: { ageBand: "18-24", guardianConsent: null } },
    { id: BEN, createdAt: now, updatedAt: now, about: { ageBand: "25-34", guardianConsent: null } },
    { id: DEMO, createdAt: now, updatedAt: now, about: { ageBand: "25-34", guardianConsent: null, demo: true } },
    { id: KID, createdAt: now, updatedAt: now, about: { ageBand: "under-16", guardianConsent: null } },
  ]);
});
beforeEach(() => {
  current = ADA;
  calls.length = 0;
  platforms();
  vi.spyOn(console, "warn").mockImplementation(() => {});
});
afterEach(async () => {
  current = ADA;
  await one.DELETE(new Request("https://skillbridge.example", { method: "DELETE" }), ctx("github"));
  await one.DELETE(new Request("https://skillbridge.example", { method: "DELETE" }), ctx("youtube"));
  vi.unstubAllGlobals();
});

describe("successful connections", () => {
  it("connects GitHub through its own consent page, with no scopes and no password", async () => {
    const consent = await begin("github");
    expect(consent.origin + consent.pathname).toBe("https://github.com/login/oauth/authorize");
    expect(consent.searchParams.get("scope")).toBeNull();
    expect(consent.searchParams.get("code_challenge_method")).toBe("S256");
    expect(consent.searchParams.get("redirect_uri")).toBe("https://skillbridge.example/api/connect/github/callback");

    const result = await back("github", { code: "auth-code", state: consent.searchParams.get("state")! });
    expect(result.get("connected")).toBe("github");
    expect(result.get("import_error")).toBeNull();

    const body = await view();
    expect(body.connections).toEqual([expect.objectContaining({ platform: "github", status: "connected", displayName: "Ada", itemCount: 1 })]);
    const text = JSON.stringify(body);
    expect(text).not.toContain("SECRET");
    expect(text).not.toMatch(/accessToken|refreshToken|Enc"/);
    // Stored encrypted, never in plain text.
    const [row] = await rows(ADA);
    expect(row.accessTokenEnc).toMatch(/^v1\./);
    expect(row.accessTokenEnc).not.toContain(GH_TOKEN);
    // Imported work is evidence for discovery; engagement numbers are never requested.
    expect(JSON.stringify(await connectionEvidence(ADA))).toContain("Stock tracker for my stall");
    expect(calls.some((u) => /stargazers|followers|subscriberCount|statistics/.test(u))).toBe(false);
  });

  it("connects YouTube with only the read-only permission", async () => {
    const consent = await begin("youtube");
    expect(consent.origin + consent.pathname).toBe("https://accounts.google.com/o/oauth2/v2/auth");
    expect(consent.searchParams.get("scope")).toBe(YT_SCOPE);
    const result = await back("youtube", { code: "auth-code", state: consent.searchParams.get("state")! });
    expect(result.get("connected")).toBe("youtube");
    const body = await view();
    expect(body.connections).toEqual([expect.objectContaining({ platform: "youtube", status: "connected", displayName: "Ada makes", itemCount: 1 })]);
    expect(JSON.stringify(body)).not.toContain("SECRET");
    expect(calls.some((u) => u.includes("part=statistics") || u.includes("statistics"))).toBe(false);
  });
});

describe("failed authorisation", () => {
  it("connects nothing when the person declines on the platform", async () => {
    const consent = await begin("github");
    const result = await back("github", { error: "access_denied", state: consent.searchParams.get("state")! });
    expect(result.get("connect_error")).toBe("denied");
    expect(await rows(ADA)).toEqual([]);
  });

  it("connects nothing when the platform rejects the code", async () => {
    platforms({ ghToken: { error: "bad_verification_code" } });
    const consent = await begin("github");
    expect((await back("github", { code: "stale", state: consent.searchParams.get("state")! })).get("connect_error")).toBe("failed");
    expect(await rows(ADA)).toEqual([]);
  });

  it("rejects a forged, replayed or someone else's connection attempt", async () => {
    expect((await back("github", { code: "x", state: "forged" })).get("connect_error")).toBe("invalid_state");
    const consent = await begin("github");
    const state = consent.searchParams.get("state")!;
    current = BEN; // Ben can't finish Ada's attempt
    expect((await back("github", { code: "x", state })).get("connect_error")).toBe("invalid_state");
    expect(await rows(BEN)).toEqual([]);
    current = ADA; // and the attempt is used up
    expect((await back("github", { code: "x", state })).get("connect_error")).toBe("invalid_state");
    expect(await rows(ADA)).toEqual([]);
  });

  it("keeps the connection but reports it when the first import fails", async () => {
    platforms({ api: (u) => (u.endsWith("api.github.com/user") ? new Response("", { status: 503 }) : null) });
    const result = await connect("github");
    expect(result.get("connected")).toBe("github");
    expect(result.get("import_error")).toBe("unavailable");
    expect((await view()).connections[0]).toMatchObject({ status: "error", itemCount: 0 });
  });
});

describe("missing permissions", () => {
  it("connects nothing when the YouTube permission is unticked", async () => {
    platforms({ ytToken: { access_token: YT_TOKEN, expires_in: 3600, scope: "openid email" } });
    expect((await connect("youtube")).get("connect_error")).toBe("missing_permission");
    expect(await rows(ADA)).toEqual([]);
  });

  it("asks to reconnect when YouTube later refuses for lack of permission", async () => {
    await connect("youtube");
    platforms({ api: (u) => (u.includes("/youtube/v3/") ? json({ error: { errors: [{ reason: "insufficientPermissions" }] } }, 403) : null) });
    const res = await sync.POST(post("/api/connect/youtube/sync"), ctx("youtube"));
    expect(res.status).toBe(502);
    expect((await res.json()).error.message).toMatch(/permission/i);
    expect((await view()).connections[0]).toMatchObject({ status: "needs_reconnect" });
    expect(await connectionEvidence(ADA)).toEqual([]);
  });
});

describe("revoked access", () => {
  it("marks the account for reconnecting, stops using its data, and reconnects cleanly", async () => {
    await connect("github");
    platforms({ api: (u) => (u.includes("api.github.com") && !u.includes("/grant") ? new Response("", { status: 401 }) : null) });
    const res = await sync.POST(post("/api/connect/github/sync"), ctx("github"));
    expect(res.status).toBe(401);
    expect((await res.json()).error.message).toMatch(/reconnect/i);
    expect((await view()).connections[0]).toMatchObject({ status: "needs_reconnect", lastError: expect.stringMatching(/reconnect/i) });
    expect(await connectionEvidence(ADA)).toEqual([]);

    platforms();
    expect((await connect("github")).get("connected")).toBe("github");
    expect((await view()).connections[0]).toMatchObject({ status: "connected", lastError: null });
    expect(await rows(ADA)).toHaveLength(1);
  });

  it("asks to reconnect when an expired YouTube token can no longer be refreshed", async () => {
    await connect("youtube");
    await db.update(schema.connections).set({ expiresAt: new Date(Date.now() - 60_000).toISOString() }).where(eq(schema.connections.profileId, ADA));
    platforms({ ytToken: { error: "invalid_grant" } });
    expect((await sync.POST(post("/api/connect/youtube/sync"), ctx("youtube"))).status).toBe(401);
    expect((await view()).connections[0]).toMatchObject({ status: "needs_reconnect" });
  });
});

describe("disconnected accounts", () => {
  it("revokes access, deletes tokens and imported data, and clears what was written from it", async () => {
    await connect("github");
    const ev = (sourceId: string, kind: string, label: string) => ({ sourceId, kind, label, quote: kind === "account" ? "Stock tracker" : "On my own" });
    await db.insert(schema.analyses).values({
      id: "skills-ada",
      profileId: ADA,
      kind: "skills",
      mode: "live",
      inputHash: "h",
      createdAt: now,
      data: {
        version: 3,
        analysis: {
          summary: "Your shop repository shows strong coding.",
          moreInfoRequests: [],
          skills: [
            { id: "coding", type: "demonstrated", explanation: "Your shop repo tracks stock.", evidence: [ev("account:github:repo:ada/shop", "account", "GitHub repository: shop (connected)")] },
            {
              id: "selling",
              type: "demonstrated",
              level: "advanced",
              confidence: "high",
              confidenceScore: 85,
              explanation: "You built a stock tracker for your stall.",
              nextStep: "Add tests to the shop repo.",
              transferableTo: "Shop software",
              evidence: [ev("account:github:repo:ada/shop", "account", "GitHub repository: shop (connected)"), ev("answer:selling.how", "answer", "Selling: how")],
            },
          ],
        },
      },
    });

    const res = await one.DELETE(new Request("https://skillbridge.example", { method: "DELETE" }), ctx("github"));
    expect(await res.json()).toEqual({ revoked: true, connections: [] });
    expect(calls.some((u) => u.includes("/applications/gh-id/grant"))).toBe(true);
    expect(await rows(ADA)).toEqual([]);
    expect(await db.select().from(schema.oauthStates).where(eq(schema.oauthStates.profileId, ADA))).toEqual([]);
    expect(await connectionEvidence(ADA)).toEqual([]);

    const saved = (await db.select().from(schema.analyses).where(eq(schema.analyses.id, "skills-ada")))[0].data as {
      analysis: { summary: string; skills: Array<Record<string, unknown> & { evidence: Array<{ sourceId: string }> }> };
    };
    const text = JSON.stringify(saved);
    expect(text).not.toMatch(/\brepo(?:sitory)?\b|stock tracker|account:github/i);
    expect(saved.analysis.skills.map((s) => s.id)).toEqual(["selling"]);
    // Without the repository, only a self-reported answer is left: no longer "demonstrated".
    expect(saved.analysis.skills[0]).toMatchObject({ type: "self-reported", level: "intermediate", confidence: "medium", nextStep: null, transferableTo: null });
    expect(saved.analysis.skills[0].confidenceScore).toBeLessThanOrEqual(55);
  });

  it("still deletes everything locally when the platform can't be reached", async () => {
    await connect("youtube");
    platforms({ api: (u) => (u.includes("/revoke") ? new Response("", { status: 503 }) : null) });
    const res = await one.DELETE(new Request("https://skillbridge.example", { method: "DELETE" }), ctx("youtube"));
    expect((await res.json()).revoked).toBe(false);
    expect(await rows(ADA)).toEqual([]);
  });

  it("can't sync a disconnected account, and disconnecting twice is harmless", async () => {
    expect((await sync.POST(post("/api/connect/github/sync"), ctx("github"))).status).toBe(502);
    const res = await one.DELETE(new Request("https://skillbridge.example", { method: "DELETE" }), ctx("github"));
    expect(res.status).toBe(200);
  });

  it("only ever disconnects your own account", async () => {
    await connect("github");
    current = BEN;
    await one.DELETE(new Request("https://skillbridge.example", { method: "DELETE" }), ctx("github"));
    expect(await rows(ADA)).toHaveLength(1);
    expect((await view()).connections).toEqual([]);
  });
});

describe("who can connect, and what else is offered", () => {
  it("never connects real accounts to the fictional demo profile", async () => {
    current = DEMO;
    const res = await start.POST(post("/api/connect/github/start"), ctx("github"));
    expect(new URL(res.headers.get("location")!).searchParams.get("connect_error")).toBe("demo");
    expect(await db.select().from(schema.oauthStates).where(eq(schema.oauthStates.profileId, DEMO))).toEqual([]);
    expect((await view()).demo).toBe(true);
  });

  it("needs a guardian's agreement for under-18s", async () => {
    current = KID;
    const res = await start.POST(post("/api/connect/youtube/start"), ctx("youtube"));
    expect(new URL(res.headers.get("location")!).searchParams.get("connect_error")).toBe("guardian");
  });

  it("explains why it can't connect until the site's keys are set", async () => {
    vi.stubEnv("GITHUB_CLIENT_SECRET", "");
    const res = await start.POST(post("/api/connect/github/start"), ctx("github"));
    expect(new URL(res.headers.get("location")!).searchParams.get("connect_error")).toBe("not_available");
    vi.stubEnv("GITHUB_CLIENT_SECRET", "gh-secret");
  });

  it("offers public links for platforms that need approval, with the reason", async () => {
    const body = await view();
    expect(body.otherPlatforms.map((p) => p.id)).toEqual(["linkedin", "instagram", "tiktok", "facebook", "behance"]);
    for (const p of body.otherPlatforms) expect(p.reason.length).toBeGreaterThan(30);
  });

  it("rejects unknown platforms", async () => {
    expect((await start.POST(post("/api/connect/instagram/start"), ctx("instagram"))).status).toBe(404);
  });
});
