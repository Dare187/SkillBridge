import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

vi.stubEnv("PGLITE_DATA_DIR", "memory://");
vi.stubEnv("DATABASE_URL", "");
vi.stubEnv("SKILLBRIDGE_TOKEN_KEY", Buffer.alloc(32, 9).toString("base64"));
vi.stubEnv("GITHUB_CLIENT_ID", "gh-id");
vi.stubEnv("GITHUB_CLIENT_SECRET", "gh-secret");
vi.stubEnv("SKILLBRIDGE_BASE_URL", "https://skillbridge.example");

const { getDb, schema } = await import("@/lib/db");
const { beginConnection, completeConnection, connectionEvidence, connectionViews, disconnect, importConnection } = await import("./connections");
const { platformInfo } = await import("@/lib/integrations/registry");
const { eq } = await import("drizzle-orm");
const db = await getDb();

const json = (body: unknown, init: ResponseInit = {}) => new Response(JSON.stringify(body), { status: 200, headers: { "content-type": "application/json" }, ...init });

let tokenCalls = 0;
function githubFake({ tokenBody = { access_token: "gho_live_token", scope: "" } as Record<string, unknown>, revokeStatus = 204 } = {}) {
  tokenCalls = 0;
  vi.stubGlobal("fetch", async (url: string) => {
    if (url.includes("/login/oauth/access_token")) {
      tokenCalls++;
      return json(tokenBody);
    }
    if (url.endsWith("/user")) return json({ id: 7, login: "ada", name: "Ada", html_url: "https://github.com/ada", bio: null });
    if (url.includes("/repos?")) return json([{ name: "shop", full_name: "ada/shop", html_url: "h", description: "Store", fork: false, archived: false, pushed_at: "x" }]);
    if (url.includes("/grant")) return new Response(null, { status: revokeStatus });
    return json({});
  });
}

const P1 = "11111111-1111-4111-8111-111111111111";
const P2 = "22222222-2222-4222-8222-222222222222";
const stateOf = (url: string) => new URL(url).searchParams.get("state")!;
const params = (o: Record<string, string>) => new URLSearchParams(o);

beforeAll(async () => {
  const now = new Date().toISOString();
  for (const id of [P1, P2]) await db.insert(schema.profiles).values({ id, createdAt: now, updatedAt: now });
});
beforeEach(() => githubFake());
afterEach(async () => {
  await disconnect(P1, "github");
  vi.unstubAllGlobals();
});

describe("OAuth connection flow", () => {
  it("is available only when credentials, key and base URL exist", () => {
    expect(platformInfo("github").status).toBe("available");
    expect(platformInfo("youtube").status).toBe("not_configured");
    expect(platformInfo("instagram").status).toBe("approval_required");
  });

  it("uses the fixed redirect URI", async () => {
    const url = new URL(await beginConnection(P1, "github"));
    expect(url.searchParams.get("redirect_uri")).toBe("https://skillbridge.example/api/connect/github/callback");
  });

  it("connects, stores tokens encrypted and never exposes them", async () => {
    const state = stateOf(await beginConnection(P1, "github"));
    expect(await completeConnection(P1, "github", params({ state, code: "abc" }))).toEqual({ importError: null });
    const [row] = await db.select().from(schema.connections);
    expect(row.accessTokenEnc).not.toContain("gho_live_token");
    const views = await connectionViews(P1);
    expect(views).toMatchObject([{ platform: "github", status: "connected", displayName: "Ada", itemCount: 1 }]);
    expect(JSON.stringify(views)).not.toContain("gho_");
    expect((await connectionEvidence(P1))[0].data.items[0].title).toBe("shop");
  });

  it("rejects a missing, unknown, replayed or mismatched state", async () => {
    await expect(completeConnection(P1, "github", params({ code: "abc" }))).rejects.toMatchObject({ code: "invalid_state" });
    await expect(completeConnection(P1, "github", params({ state: "forged", code: "abc" }))).rejects.toMatchObject({ code: "invalid_state" });

    const state = stateOf(await beginConnection(P1, "github"));
    await expect(completeConnection(P2, "github", params({ state, code: "abc" }))).rejects.toMatchObject({ code: "invalid_state" });
    // Consumed by the failed attempt: it can't be replayed by the right profile either.
    await expect(completeConnection(P1, "github", params({ state, code: "abc" }))).rejects.toMatchObject({ code: "invalid_state" });
    expect(tokenCalls).toBe(0);

    const s2 = stateOf(await beginConnection(P1, "github"));
    await expect(completeConnection(P1, "youtube", params({ state: s2, code: "abc" }))).rejects.toMatchObject({ code: "invalid_state" });
  });

  it("rejects an expired state", async () => {
    const state = stateOf(await beginConnection(P1, "github"));
    await db.update(schema.oauthStates).set({ createdAt: new Date(Date.now() - 11 * 60_000).toISOString() });
    await expect(completeConnection(P1, "github", params({ state, code: "abc" }))).rejects.toMatchObject({ code: "invalid_state" });
  });

  it("handles a denied consent without connecting", async () => {
    const state = stateOf(await beginConnection(P1, "github"));
    await expect(completeConnection(P1, "github", params({ state, error: "access_denied" }))).rejects.toMatchObject({ code: "denied" });
    expect(await connectionViews(P1)).toEqual([]);
    expect(tokenCalls).toBe(0);
  });

  it("handles a failed code exchange without connecting", async () => {
    githubFake({ tokenBody: { error: "bad_verification_code" } });
    const state = stateOf(await beginConnection(P1, "github"));
    await expect(completeConnection(P1, "github", params({ state, code: "bad" }))).rejects.toMatchObject({ code: "failed" });
    expect(await connectionViews(P1)).toEqual([]);
  });

  it("refreshes an expired token before importing", async () => {
    githubFake({ tokenBody: { access_token: "gho_1", refresh_token: "ghr_1", expires_in: 28800, scope: "" } });
    const state = stateOf(await beginConnection(P1, "github"));
    await completeConnection(P1, "github", params({ state, code: "abc" }));
    await db.update(schema.connections).set({ expiresAt: new Date(Date.now() - 1000).toISOString() });
    await importConnection(P1, "github");
    expect(tokenCalls).toBe(2);
  });

  it("asks to reconnect when the token is revoked and hides its data from analysis", async () => {
    const state = stateOf(await beginConnection(P1, "github"));
    await completeConnection(P1, "github", params({ state, code: "abc" }));
    vi.stubGlobal("fetch", async () => new Response("", { status: 401 }));
    await expect(importConnection(P1, "github")).rejects.toMatchObject({ code: "revoked" });
    expect((await connectionViews(P1))[0]).toMatchObject({ status: "needs_reconnect" });
    expect(await connectionEvidence(P1)).toEqual([]);
  });

  it("deletes tokens and imported data on disconnect, even if the platform can't be reached", async () => {
    const state = stateOf(await beginConnection(P1, "github"));
    await completeConnection(P1, "github", params({ state, code: "abc" }));
    githubFake({ revokeStatus: 503 });
    vi.spyOn(console, "warn").mockImplementation(() => {});
    expect(await disconnect(P1, "github")).toEqual({ revoked: false });
    expect(await db.select().from(schema.connections).where(eq(schema.connections.profileId, P1))).toEqual([]);
  });
});

describe("deleting imported data", () => {
  it("removes account evidence from saved analyses on disconnect", async () => {
    const state = stateOf(await beginConnection(P1, "github"));
    await completeConnection(P1, "github", params({ state, code: "abc" }));
    const ev = (sourceId: string) => ({ sourceId, kind: "account", label: "x", quote: "Store" });
    await db
      .insert(schema.analyses)
      .values({
        id: "a1",
        profileId: P1,
        kind: "skills",
        mode: "live",
        inputHash: "h",
        createdAt: new Date().toISOString(),
        data: { version: 3, analysis: { summary: "s", moreInfoRequests: [], skills: [
          { id: "a", evidence: [ev("account:github:repo:ada/shop")] },
          { id: "b", evidence: [ev("account:github:repo:ada/shop"), { ...ev("activity:selling"), kind: "activity" }] },
        ] } },
      });
    await disconnect(P1, "github");
    const data = (await db.select().from(schema.analyses).where(eq(schema.analyses.id, "a1")))[0].data as { analysis: { skills: Array<{ id: string; evidence: Array<{ sourceId: string }> }> } };
    expect(data.analysis.skills.map((s) => s.id)).toEqual(["b"]);
    expect(data.analysis.skills[0].evidence.map((e) => e.sourceId)).toEqual(["activity:selling"]);
  });
});
