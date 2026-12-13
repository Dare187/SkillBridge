import { beforeAll, describe, expect, it, vi } from "vitest";

vi.stubEnv("PGLITE_DATA_DIR", "memory://");
vi.stubEnv("DATABASE_URL", "");

// The route reads the signed-in profile from the session cookie; here we choose who is signed in.
let current: string | null = null;
vi.mock("@/lib/server/session", async () => {
  const { getDb, schema } = await import("@/lib/db");
  const { eq } = await import("drizzle-orm");
  return {
    findProfile: async () => (current ? ((await (await getDb()).select().from(schema.profiles).where(eq(schema.profiles.id, current)))[0] ?? null) : null),
  };
});

const { getDb, schema } = await import("@/lib/db");
const { GET } = await import("./route");
const db = await getDb();

const AMA = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const BAYO = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const now = new Date().toISOString();

beforeAll(async () => {
  await db.insert(schema.profiles).values([
    { id: AMA, createdAt: now, updatedAt: now, about: { name: "Ama", ageBand: "18-24", guardianConsent: null }, experience: { careerInterests: { areas: ["Design and creative media"], notes: "" } } },
    { id: BAYO, createdAt: now, updatedAt: now, about: { name: "Bayo", ageBand: "18-24", guardianConsent: null }, experience: { careerInterests: { areas: ["Finance and accounting"], notes: "secret plans" } } },
  ]);
  await db.insert(schema.connections).values({
    id: "conn-bayo", profileId: BAYO, platform: "github", displayName: "bayo-dev", status: "connected",
    accessTokenEnc: "CIPHERTEXT-SHOULD-NEVER-LEAVE", refreshTokenEnc: "REFRESH-CIPHERTEXT", connectedAt: now, updatedAt: now,
  });
});

const read = async () => JSON.stringify(await (await GET()).json());

describe("GET /api/profile/overview", () => {
  it("returns nothing without a profile", async () => {
    current = null;
    expect(JSON.parse(await read())).toEqual({ started: false });
  });

  it("shows only the signed-in person's own information", async () => {
    current = AMA;
    const ama = await read();
    expect(ama).toContain("Design and creative media");
    expect(ama).not.toContain("Finance and accounting");
    expect(ama).not.toContain("secret plans");
    expect(ama).not.toContain("bayo-dev");
    expect(JSON.parse(ama).accounts.find((a: { platform: string }) => a.platform === "github").status).toBe("not_connected");
  });

  it("shows connected accounts without ever sending tokens", async () => {
    current = BAYO;
    const bayo = await read();
    expect(JSON.parse(bayo).accounts.find((a: { platform: string }) => a.platform === "github")).toMatchObject({ status: "connected", displayName: "bayo-dev" });
    expect(bayo).not.toMatch(/CIPHERTEXT|accessToken|refreshToken/);
  });
});
