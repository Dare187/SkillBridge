import { beforeAll, describe, expect, it, vi } from "vitest";

vi.stubEnv("PGLITE_DATA_DIR", "memory://");
vi.stubEnv("DATABASE_URL", "");

const { getDb, schema } = await import("@/lib/db");
const { eq } = await import("drizzle-orm");
const { opportunitiesFor, setSaved } = await import("./opportunities-service");
const db = await getDb();

const ID = "99999999-9999-4999-8999-999999999999";
const now = new Date().toISOString();
const row = async () => (await db.select().from(schema.profiles).where(eq(schema.profiles.id, ID)))[0];

beforeAll(async () => {
  await db.insert(schema.profiles).values({ id: ID, createdAt: now, updatedAt: now, about: { ageBand: "18-24", guardianConsent: null }, savedOpportunities: ["s-bookkeeping", "gone-listing"] });
  await db.insert(schema.analyses).values({
    id: "careers-opps",
    profileId: ID,
    kind: "careers",
    mode: "demo",
    inputHash: "h",
    createdAt: now,
    data: {
      version: 1, mode: "demo", inputHash: "h", createdAt: now, removedClaims: 0,
      skills: [{ id: "customer-service", name: "Customer service", type: "demonstrated", confirmed: true }],
      careers: { intro: "Paths.", paths: [{ id: "shop", title: "Shop assistant", area: "Sales and business development", summary: "s", whyFit: "w", styleFit: "s", matchedSkills: [{ skillId: "customer-service", how: "h" }], gaps: [{ name: "Bookkeeping", importance: "helpful", type: "technical", why: "w", howToBuild: "h" }], entryRoutes: [], readiness: "strong-start", matchesInterest: false }] },
    },
  });
});

describe("opportunities service", () => {
  it("matches sample listings, says so, and explains every match", async () => {
    const res = await opportunitiesFor(await row());
    expect(res.basedOn).toBe("careers");
    expect(res.sample).toBe(true);
    expect(res.items.length).toBeGreaterThan(0);
    for (const o of res.items) {
      expect(o.source?.sample).toBe(true);
      expect(o.reasons.length).toBeGreaterThan(0);
    }
  });

  it("only keeps saved listings that still exist, and refuses unknown ones", async () => {
    expect((await opportunitiesFor(await row())).saved).toEqual(["s-bookkeeping"]);
    await expect(setSaved(await row(), "made-up", true)).rejects.toThrow();
    expect(await setSaved(await row(), "s-sales-assistant", true)).toEqual(["s-bookkeeping", "s-sales-assistant"]);
    expect(await setSaved(await row(), "s-bookkeeping", false)).toEqual(["s-sales-assistant"]);
  });
});
