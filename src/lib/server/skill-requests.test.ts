import { beforeEach, describe, expect, it, vi } from "vitest";

vi.stubEnv("PGLITE_DATA_DIR", "memory://");
vi.stubEnv("DATABASE_URL", "");
vi.mock("./session", () => ({ currentUser: async () => null }));

const { getDb, schema } = await import("@/lib/db");
const { MAX_REQUESTS, skillRequestSchema } = await import("@/lib/learn/request");
const { isOwnerEmail, requestedSkills, requestSkill } = await import("./skill-requests");
const db = await getDb();
const now = new Date().toISOString();
const A = "99999999-9999-4999-8999-99999999999a";
const B = "99999999-9999-4999-8999-99999999999b";

beforeEach(async () => {
  await db.delete(schema.profiles);
  await db.insert(schema.profiles).values([A, B].map((id) => ({ id, createdAt: now, updatedAt: now })));
});

describe("skill requests", () => {
  it("counts people, not clicks, and ignores capitals", async () => {
    await requestSkill(A, "Photography");
    await requestSkill(A, "photography");
    await requestSkill(B, "PHOTOGRAPHY");
    await requestSkill(B, "Animation");
    expect((await requestedSkills()).map((r) => [r.skill, Number(r.people)])).toEqual([["photography", 2], ["animation", 1]]);
  });

  it("limits each person and forgets requests with the profile", async () => {
    for (let i = 0; i < MAX_REQUESTS; i++) expect(await requestSkill(A, `skill ${i}`)).toBe(true);
    expect(await requestSkill(A, "one more")).toBe(false);
    expect(await requestSkill(A, "skill 1")).toBe(true);
    await db.delete(schema.profiles);
    expect(await requestedSkills()).toEqual([]);
  });

  it("accepts skill names only", () => {
    expect(skillRequestSchema.parse({ skill: "  video   editing " }).skill).toBe("video editing");
    for (const skill of ["", "x", "123", "see www.spam.com", "me@example.com", "a".repeat(61)]) expect(skillRequestSchema.safeParse({ skill }).success, skill).toBe(false);
  });

  it("shows the list to listed owners only", () => {
    expect(isOwnerEmail("me@example.com")).toBe(false);
    vi.stubEnv("OWNER_EMAILS", "Me@example.com, other@example.com");
    expect(isOwnerEmail("ME@example.com")).toBe(true);
    expect(isOwnerEmail("example.com")).toBe(false);
  });
});
