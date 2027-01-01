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
const insights = (await import("@/app/api/analysis/insights/route")).GET;
const careers = (await import("@/app/api/analysis/careers/route")).GET;
const roadmapRoute = (await import("@/app/api/analysis/roadmap/route")).GET;
const projectsRoute = (await import("@/app/api/analysis/projects/route")).GET;
const report = (await import("@/app/api/report/route")).GET;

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

describe("results built on a disconnected account", () => {
  const EVE = "c0000000-0000-4000-8000-000000000005";
  /** Day 1 is ten days ago: YouTube details are removed after 30 days, so fixed dates would stop working. */
  const at = (day: number) => new Date(Date.now() - (11 - day) * 86_400_000).toISOString();
  const ev = (sourceId: string, kind: string, label: string, quote: string) => ({ sourceId, kind, label, quote });
  const GH = ev("account:github:repo:ada/shop", "account", "GitHub repository: shop (connected)", "Stock tracker for my stall");
  const YT = ev("account:youtube:video:v1", "account", "YouTube video: Pricing a stall (connected)", "How I price stock");
  const ANSWER = ev("answer:selling.how", "answer", "Selling: how", "On my own at the market");
  const skill = (id: string, name: string, evidence: unknown[], extra: Record<string, unknown> = {}) => ({
    id,
    name,
    category: "Digital and technology",
    type: "demonstrated",
    level: "intermediate",
    confidence: "high",
    confidenceScore: 80,
    explanation: `You showed ${name}.`,
    nextStep: null,
    transferableTo: null,
    evidence,
    ...extra,
  });
  const task = (id: string, skillName: string, skillKind: "have" | "gap", detail: string) => ({ id, title: `Task ${id}`, detail, kind: "build", hours: 2, skill: skillName, skillKind, output: "A short write-up" });
  const roadmap = {
    intro: "A plan built on your skills. Your GitHub shows you can code.",
    phases: (["learn", "build", "ready"] as const).map((phase, i) => ({
      phase,
      goal: "Practise pricing with a friend at the market.",
      milestone: "A priced stall layout you can show.",
      successIndicators: [],
      weeks: [
        { week: i * 4 + 1, focus: "Pricing", tasks: [task(`t${i}a`, "TypeScript", "have", "Polish the code at github.com/ada/shop. Then write down what it does.")] },
        { week: i * 4 + 2, focus: "Video", tasks: [task(`t${i}b`, "Selling", "have", "Rewatch Pricing a stall and note three lessons.")] },
      ],
    })),
  };
  const projects = {
    intro: "Projects for retail work. Start from the Stock tracker for my stall.",
    projects: [
      {
        id: "p1",
        title: "Price a market stall",
        summary: "Plan prices for ten items. Reuse your GitHub repository for the sums.",
        level: "starter",
        skills: [
          { skill: "TypeScript", skillKind: "have" },
          { skill: "Selling", skillKind: "have" },
        ],
        steps: ["List ten items you could sell.", "Set a price for each one and explain why.", "Ask a friend if the prices feel fair."],
        deliverables: ["A price list"],
        evidence: ["A photo of your price list"],
        showEmployers: "Show how you priced items for profit.",
        hours: 4,
        tools: [],
      },
    ],
  };
  const progress = { "road-eve": ["t0a", "t0b"] };
  const proof = { projectsId: "proj-eve", items: { p1: { status: "in-progress", note: "My own write-up of the stall.", link: null, uploadIds: [], stepsDone: [0, 1], updatedAt: at(5) } }, archive: [] };

  const data = async (id: string) => (await db.select().from(schema.analyses).where(eq(schema.analyses.id, id)))[0]?.data as Record<string, unknown> | undefined;
  /** Text that only the GitHub account could have supplied. */
  const FROM_GITHUB = /ada\/shop|stock tracker for my stall|your github|github repository|\(connected\)/i;

  beforeAll(async () => {
    await db.insert(schema.profiles).values({ id: EVE, createdAt: now, updatedAt: now, about: { ageBand: "25-34", guardianConsent: null }, roadmapProgress: progress, projectProof: proof });
    const row = (id: string, kind: string, day: number, payload: Record<string, unknown>) => ({ id, profileId: EVE, kind, mode: "live", inputHash: "h", createdAt: at(day), data: { createdAt: at(day), ...payload } });
    await db.insert(schema.analyses).values([
      // Made before any account was used: left alone.
      row("eve-insights-old", "insights", 1, { version: 1, mode: "live", inputHash: "h", removedClaims: 0, skills: [], insights: { summary: "From your answers: you like selling." } }),
      row("eve-skills", "skills", 2, {
        version: 3,
        analysis: {
          summary: "Your shop repository and videos show real work.",
          moreInfoRequests: [],
          skillsToDevelop: [],
          skills: [skill("coding", "TypeScript", [GH]), skill("selling", "Selling", [GH, ANSWER]), skill("video", "Video editing", [YT])],
        },
      }),
      row("eve-insights", "insights", 3, {
        version: 1,
        mode: "live",
        inputHash: "h",
        removedClaims: 0,
        skills: [{ id: "coding", name: "TypeScript", type: "demonstrated", confirmed: true }],
        insights: { summary: "Your shop repo shows you can build tools for your stall.", strengths: [{ title: "Building", explanation: "Stock tracker for my stall.", skillIds: ["coding"] }], style: [], directions: [] },
      }),
      row("eve-careers", "careers", 3, {
        version: 1,
        mode: "live",
        inputHash: "h",
        removedClaims: 0,
        skills: [{ id: "coding", name: "TypeScript", type: "demonstrated", confirmed: true }],
        careers: { intro: "Paths built on your code.", paths: [{ id: "dev", title: "Junior developer", whyFit: "Your ada/shop repository shows TypeScript.", matchedSkills: [{ skillId: "coding", how: "Stock tracker" }] }] },
      }),
      row("eve-roadmap", "roadmap", 4, { version: 1, id: "road-eve", roadmap, pathId: "dev", pathTitle: "Junior developer", hoursPerWeek: 4, mode: "live", careersCreatedAt: at(3), removedClaims: 0 }),
      row("eve-projects", "projects", 4, { version: 1, id: "proj-eve", projects, pathId: "dev", pathTitle: "Junior developer", mode: "live", careersCreatedAt: at(3), removedClaims: 0 }),
    ]);
  });

  it("withdraws insights and careers, scrubs roadmaps and projects, and keeps everything else", async () => {
    current = EVE;
    await connect("github");
    await connect("youtube");
    current = EVE;
    await one.DELETE(new Request("https://skillbridge.example", { method: "DELETE" }), ctx("github"));

    // Insights and career paths: unavailable until made again, with the reason, and their text deleted.
    const i = (await (await insights()).json()) as { result: unknown; withdrawn: { platform: string } | null };
    expect(i.result).toBeNull();
    expect(i.withdrawn?.platform).toBe("github");
    const c = (await (await careers()).json()) as { result: unknown; withdrawn: { platform: string } | null };
    expect(c.result).toBeNull();
    expect(c.withdrawn?.platform).toBe("github");
    for (const id of ["eve-insights", "eve-careers"]) {
      const stored = JSON.stringify(await data(id));
      expect(stored).not.toMatch(FROM_GITHUB);
      expect(stored).not.toMatch(/repo|TypeScript|Junior developer/i);
    }

    // Roadmap: still there (the person's ticks are kept) but out of date, with the account's sentences gone.
    const r = (await (await roadmapRoute(new Request("https://skillbridge.example/api/analysis/roadmap"))).json()) as {
      result: { roadmap: typeof roadmap; withdrawn?: { platform: string } };
      stale: boolean;
      withdrawn: { platform: string } | null;
      progress: { done: string[] } | null;
    };
    expect(r.stale).toBe(true);
    expect(r.withdrawn?.platform).toBe("github");
    const roadmapText = JSON.stringify(r.result.roadmap);
    expect(roadmapText).not.toMatch(FROM_GITHUB);
    expect(roadmapText).toContain("A plan built on your skills.");
    expect(roadmapText).toContain("Then write down what it does.");
    expect(roadmapText).toContain("Practise pricing with a friend");
    // YouTube is still connected: its details stay.
    expect(roadmapText).toContain("Rewatch Pricing a stall");
    const tasks = r.result.roadmap.phases.flatMap((p) => p.weeks.flatMap((w) => w.tasks));
    // TypeScript was only ever shown by the repository, so it's no longer listed as a skill they have.
    expect(tasks.filter((t) => t.skill === "TypeScript").every((t) => t.skillKind === "gap")).toBe(true);
    expect(tasks.filter((t) => t.skill === "Selling").every((t) => t.skillKind === "have")).toBe(true);
    expect(r.progress?.done).toEqual(["t0a", "t0b"]);

    // Projects: same, and the person's own proof is untouched.
    const p = (await (await projectsRoute()).json()) as { result: { projects: typeof projects }; stale: boolean; withdrawn: { platform: string } | null; proof: Record<string, { note: string; status: string }> };
    expect(p.stale).toBe(true);
    expect(p.withdrawn?.platform).toBe("github");
    const projectsText = JSON.stringify(p.result.projects);
    expect(projectsText).not.toMatch(FROM_GITHUB);
    expect(projectsText).toContain("Plan prices for ten items.");
    expect(p.result.projects.projects[0].skills).toEqual([
      { skill: "TypeScript", skillKind: "gap" },
      { skill: "Selling", skillKind: "have" },
    ]);
    expect(p.proof.p1).toMatchObject({ status: "in-progress", note: "My own write-up of the stall." });
    const profile = (await db.select().from(schema.profiles).where(eq(schema.profiles.id, EVE)))[0];
    expect(profile.roadmapProgress).toEqual(progress);
    expect(profile.projectProof).toEqual(proof);

    // Made before the account was used: untouched.
    expect(await data("eve-insights-old")).toMatchObject({ insights: { summary: "From your answers: you like selling." } });
    expect(await data("eve-insights-old")).not.toHaveProperty("withdrawn");
    // The other platform's evidence is untouched.
    const skills = JSON.stringify(await data("eve-skills"));
    expect(skills).toContain("account:youtube:video:v1");
    expect(skills).not.toMatch(/account:github/);
    expect((await rows(EVE)).map((x) => x.platform)).toEqual(["youtube"]);

    // The report presents nothing from GitHub as current.
    const rep = JSON.stringify(await (await report()).json());
    expect(rep).not.toMatch(/ada\/shop|stock tracker|github/i);
    expect(rep).toContain("YouTube video: Pricing a stall (connected)");
    expect(rep).not.toMatch(/Junior developer/);

    // Disconnecting YouTube too removes its details in turn.
    await one.DELETE(new Request("https://skillbridge.example", { method: "DELETE" }), ctx("youtube"));
    const after = JSON.stringify(((await data("eve-roadmap")) as { roadmap: unknown }).roadmap);
    expect(after).not.toMatch(/Pricing a stall|\(connected\)/);
    expect(after).toContain("Practise pricing with a friend");
    expect(JSON.stringify(await data("eve-skills"))).not.toMatch(/account:youtube/);
  });

  it("leaves results alone when no saved analysis used the account", async () => {
    current = BEN;
    await db.insert(schema.analyses).values({
      id: "ben-insights",
      profileId: BEN,
      kind: "insights",
      mode: "live",
      inputHash: "h",
      createdAt: now,
      data: { version: 1, mode: "live", inputHash: "h", createdAt: now, removedClaims: 0, skills: [], insights: { summary: "From your answers." } },
    });
    await connect("github");
    await one.DELETE(new Request("https://skillbridge.example", { method: "DELETE" }), ctx("github"));
    expect(await data("ben-insights")).not.toHaveProperty("withdrawn");
  });
});

describe("finding an account's text", () => {
  it("removes only sentences that name the account, and never on a one-word title", async () => {
    const { accountMarkers, scrubText, REMOVED_TEXT } = await import("@/lib/server/withdraw");
    const markers = accountMarkers(
      "GitHub",
      { profile: { displayName: "Ada", url: "https://github.com/ada", bio: null }, items: [{ id: "repo:ada/portfolio", kind: "repository", title: "portfolio", url: "https://github.com/ada/portfolio", text: "" }], notes: [] },
      [],
    );
    // "portfolio" alone is ordinary advice, not a pointer to the account.
    expect(scrubText("Build a portfolio of three pieces.", markers)).toEqual({ text: "Build a portfolio of three pieces.", changed: false });
    expect(scrubText("Tidy ada/portfolio. Then share it.", markers)).toEqual({ text: "Then share it.", changed: true });
    expect(scrubText("Link your GitHub profile.", markers).text).toBe(REMOVED_TEXT);
    expect(scrubText("Put your code on GitHub when you're ready.", markers).changed).toBe(false);
  });
});
