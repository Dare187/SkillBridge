import { beforeEach, describe, expect, it, vi } from "vitest";

vi.stubEnv("PGLITE_DATA_DIR", "memory://");
vi.stubEnv("DATABASE_URL", "");

const { getDb, schema } = await import("@/lib/db");
const { eq } = await import("drizzle-orm");
const { findSkillPath } = await import("@/lib/learn/catalogue");
const { chooseTrack, learnCards, learnPath, learnRoadmap, sendProof, startPath } = await import("./learn-service");
const db = await getDb();

const ID = "99999999-9999-4999-8999-999999999977";
const now = new Date().toISOString();
const row = async () => (await db.select().from(schema.profiles).where(eq(schema.profiles.id, ID)))[0];
const path = findSkillPath("social-media-design")!;
const proof = (i: number, extra = {}) => ({ skillId: path.id, stepId: path.steps[i].id, answer: path.steps[i].check.answer, note: "I made a poster for my aunt's shop.", link: "", ...extra });

beforeEach(async () => {
  await db.delete(schema.profiles).where(eq(schema.profiles.id, ID));
  await db.insert(schema.profiles).values({ id: ID, createdAt: now, updatedAt: now, about: { ageBand: "18-24" } });
});

describe("skill paths", () => {
  it("opens steps in order, only after proof", async () => {
    await expect(sendProof(await row(), proof(0))).rejects.toMatchObject({ status: 409 });
    await startPath(await row(), path.id, 60);
    await expect(sendProof(await row(), proof(1))).rejects.toThrow(/before this one/);
    await sendProof(await row(), proof(0));
    const view = (await learnPath(await row(), path.id))!;
    expect(view.plan.slice(0, 3).map((s) => s.state)).toEqual(["done", "current", "locked"]);
    expect(view.done).toBe(1);
  });

  it("keeps the step closed on a wrong answer, and never sends the answer or locked steps to the browser", async () => {
    await startPath(await row(), path.id, 60);
    const wrong = (path.steps[0].check.answer + 1) % 3;
    await expect(sendProof(await row(), proof(0, { answer: wrong }))).rejects.toMatchObject({ status: 422 });
    const view = (await learnPath(await row(), path.id))!;
    expect(view.done).toBe(0);
    expect(view.plan[1].open).toBeUndefined();
    expect(JSON.stringify(view)).not.toContain(path.steps[0].check.why);
  });

  it("changes the daily time without losing progress", async () => {
    await startPath(await row(), path.id, 60);
    await sendProof(await row(), proof(0));
    const last = (v: { plan: { days: { to: number } }[] }) => v.plan[v.plan.length - 1].days.to;
    const before = last((await learnPath(await row(), path.id))!);
    await startPath(await row(), path.id, 30);
    const after = (await learnPath(await row(), path.id))!;
    expect(after.done).toBe(1);
    expect(last(after)).toBeGreaterThan(before);
  });

  it("a double click saves once, and completing every step finishes the path", async () => {
    await startPath(await row(), path.id, 120);
    const r = await row();
    await Promise.all([sendProof(r, proof(0)), sendProof(r, proof(0))]);
    for (let i = 1; i < path.steps.length; i++) await sendProof(await row(), proof(i));
    const card = (await learnCards(await row())).find((c) => c.id === path.id)!;
    expect(card.done).toBe(card.steps);
  });

  it("refuses links from under-18s without a guardian's agreement, private addresses and unknown skills", async () => {
    await startPath(await row(), path.id, 60);
    await expect(sendProof(await row(), proof(0, { link: "http://localhost:3000" }))).rejects.toMatchObject({ status: 422 });
    await db.update(schema.profiles).set({ about: { ageBand: "16-17" } }).where(eq(schema.profiles.id, ID));
    await expect(sendProof(await row(), proof(0, { link: "https://example.com/work" }))).rejects.toMatchObject({ status: 403 });
    await sendProof(await row(), proof(0));
    await expect(startPath(await row(), "made-up", 60)).rejects.toMatchObject({ status: 404 });
  });
});

describe("roadmap", () => {
  it("runs through the skills in order, with days that depend on the skill set and daily time", async () => {
    await chooseTrack(await row(), "social-media-management", 60);
    const social = learnRoadmap(await row())!;
    expect(social.totalDays).toBe(social.standardDays);
    expect(social.skills.map((s) => s.state)).toEqual(["current", "next", "next"]);
    expect(social.skills[0].days.from).toBe(1);
    expect(social.skills[2].days.to).toBe(social.totalDays);
    await chooseTrack(await row(), "social-media-management", 120);
    expect(learnRoadmap(await row())!.totalDays).toBeLessThan(social.totalDays);
    await chooseTrack(await row(), "web-development", 60);
    expect(learnRoadmap(await row())!.totalDays).not.toBe(social.totalDays);
  });

  it("moves to the next skill when one is finished, and keeps it finished in another skill set", async () => {
    await chooseTrack(await row(), "social-media-management", 60);
    for (let i = 0; i < path.steps.length; i++) await sendProof(await row(), proof(i));
    const after = learnRoadmap(await row())!;
    expect(after.skills.map((s) => s.state)).toEqual(["done", "current", "next"]);
    expect(after.now?.skillId).toBe("social-media-strategy");
    expect((await learnPath(await row(), path.id))!.roadmap?.next?.id).toBe("social-media-strategy");
    // The next skill's days carry on from the first one's.
    const next = (await learnPath(await row(), "social-media-strategy"))!;
    expect(next.plan[0].days).toEqual(after.now!.days);
    await chooseTrack(await row(), "web-development", 60);
    await chooseTrack(await row(), "social-media-management", 60);
    expect(learnRoadmap(await row())!.done).toBe(path.steps.length);
  });

  it("has none until a skill set is chosen, and refuses unknown ones", async () => {
    expect(learnRoadmap(await row())).toBeNull();
    await expect(chooseTrack(await row(), "made-up", 60)).rejects.toMatchObject({ status: 404 });
  });
});
