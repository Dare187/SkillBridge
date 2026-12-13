import { beforeAll, describe, expect, it, vi } from "vitest";

vi.stubEnv("PGLITE_DATA_DIR", "memory://");
vi.stubEnv("DATABASE_URL", "");
vi.stubEnv("SKILLBRIDGE_AI_MODE", "demo");

const { getDb, schema } = await import("@/lib/db");
const { eq } = await import("drizzle-orm");
const { completedProjects, latestProjects, proofFor, runProjects, updateProof, ProofError } = await import("./proof-service");
const db = await getDb();

const ADULT = "33333333-3333-4333-8333-333333333333";
const CHILD = "44444444-4444-4444-8444-444444444444";
const LEGACY = "55555555-5555-4555-8555-555555555555";
const SWITCHER = "66666666-6666-4666-8666-666666666666";
const PARALLEL = "77777777-7777-4777-8777-777777777777";
const MANY = "88888888-8888-4888-8888-888888888888";
const now = new Date().toISOString();

const careers = (profileId: string) => ({
  id: `careers-${profileId}`,
  profileId,
  kind: "careers",
  mode: "demo",
  inputHash: "h",
  createdAt: now,
  data: {
    version: 1,
    mode: "demo",
    inputHash: "h",
    createdAt: now,
    removedClaims: 0,
    skills: [{ id: "customer-service", name: "Customer service", type: "demonstrated", confirmed: true }],
    careers: {
      intro: "Paths your skills point to.",
      paths: [
        {
          id: "shop-assistant",
          title: "Shop assistant",
          area: "Sales and business development",
          summary: "Helping customers and keeping a shop running.",
          whyFit: "You already help in a shop.",
          styleFit: "You like working with people.",
          matchedSkills: [{ skillId: "customer-service", how: "Core of the job." }],
          gaps: [{ name: "Basic digital skills", importance: "essential", type: "technical", why: "Shops use phones.", howToBuild: "Take a free spreadsheet course." }],
          entryRoutes: ["Ask local shops about weekend work."],
          readiness: "strong-start",
          matchesInterest: false,
        },
      ],
    },
  },
});

const row = async (id: string) => (await db.select().from(schema.profiles).where(eq(schema.profiles.id, id)))[0];
const upload = async (profileId: string, id: string) =>
  db.insert(schema.uploads).values({ id, profileId, kind: "proof", originalName: "photo.png", mimeType: "image/png", sizeBytes: 4, content: Buffer.from([1, 2, 3, 4]), extractedText: null, createdAt: now });

/** Same as careers(), with a second path to switch to. */
const twoPaths = (profileId: string) => {
  const c = careers(profileId);
  const second = {
    ...c.data.careers.paths[0],
    id: "office-assistant",
    title: "Office assistant",
    gaps: [{ name: "Spreadsheets", importance: "essential", type: "technical", why: "Offices keep records.", howToBuild: "Practise with a free spreadsheet app." }],
  };
  return { ...c, data: { ...c.data, careers: { ...c.data.careers, paths: [...c.data.careers.paths, second] } } };
};
const analysesCount = async (profileId: string) =>
  (await db.select().from(schema.analyses).where(eq(schema.analyses.profileId, profileId))).filter((r) => r.kind === "projects").length;
const NOTE = "I made a price list for my aunt's shop and customers now read it first.";

beforeAll(async () => {
  await db.insert(schema.profiles).values({ id: ADULT, createdAt: now, updatedAt: now, about: { ageBand: "18-24", guardianConsent: null } });
  await db.insert(schema.profiles).values({ id: CHILD, createdAt: now, updatedAt: now, about: { ageBand: "under-16", guardianConsent: null } });
  await db.insert(schema.profiles).values({ id: LEGACY, createdAt: now, updatedAt: now, about: { ageBand: "18-24", guardianConsent: null } });
  await db.insert(schema.profiles).values({ id: SWITCHER, createdAt: now, updatedAt: now, about: { ageBand: "18-24", guardianConsent: null } });
  for (const id of [PARALLEL, MANY]) await db.insert(schema.profiles).values({ id, createdAt: now, updatedAt: now, about: { ageBand: "18-24", guardianConsent: null } });
  await db.insert(schema.analyses).values([careers(ADULT), careers(CHILD), careers(LEGACY), twoPaths(SWITCHER), twoPaths(PARALLEL), twoPaths(MANY)]);
});

describe("proof of work", () => {
  it("creates projects and reuses them when nothing changed", async () => {
    const first = await runProjects(await row(ADULT));
    expect(first.pathId).toBe("shop-assistant");
    expect(first.projects.projects.length).toBeGreaterThan(0);
    expect((await runProjects(await row(ADULT))).id).toBe(first.id);
  });

  it("won't mark a project done without proof, then accepts a write-up, a link and own files", async () => {
    const projects = await runProjects(await row(ADULT));
    const projectId = projects.projects.projects[0].id;
    await expect(updateProof(await row(ADULT), { projectId, status: "done" })).rejects.toThrow(ProofError);

    await upload(ADULT, "file-a");
    const saved = await updateProof(await row(ADULT), {
      projectId,
      note: "I made a price list for my aunt's shop and customers now read it.",
      link: "example.com/my-work",
      uploadIds: ["file-a"],
      status: "done",
    });
    expect(saved[projectId]).toMatchObject({ status: "done", link: "https://example.com/my-work", uploadIds: ["file-a"] });
    expect(saved[projectId].files.map((f) => f.id)).toEqual(["file-a"]);
  });

  it("rejects private links, other people's files and files used by another project", async () => {
    const projects = await runProjects(await row(ADULT));
    const [a, b] = projects.projects.projects.map((p) => p.id);
    await expect(updateProof(await row(ADULT), { projectId: a, link: "http://localhost:3000/x" })).rejects.toThrow(/public web address/);
    await upload(CHILD, "child-file");
    await expect(updateProof(await row(ADULT), { projectId: a, uploadIds: ["child-file"] })).rejects.toThrow(/wasn't found/);
    await expect(updateProof(await row(ADULT), { projectId: b, uploadIds: ["file-a"] })).rejects.toThrow(/another project/);
  });

  it("drops deleted files and moves the project back to in progress if it was its only proof", async () => {
    const projects = await runProjects(await row(ADULT));
    const projectId = projects.projects.projects[1].id;
    await upload(ADULT, "file-b");
    await updateProof(await row(ADULT), { projectId, uploadIds: ["file-b"], status: "done" });
    await db.delete(schema.uploads).where(eq(schema.uploads.id, "file-b"));
    const view = await proofFor(await row(ADULT), projects);
    expect(view[projectId]).toMatchObject({ status: "in-progress", uploadIds: [] });
  });

  it("needs a guardian's agreement before an under-18 adds links or files, but allows a write-up", async () => {
    const projects = await runProjects(await row(CHILD));
    const projectId = projects.projects.projects[0].id;
    await expect(updateProof(await row(CHILD), { projectId, link: "https://example.com/x" })).rejects.toThrow(/guardian/);
    await expect(updateProof(await row(CHILD), { projectId, uploadIds: ["child-file"] })).rejects.toThrow(/guardian/);
    const ok = await updateProof(await row(CHILD), { projectId, note: "I helped my school club make a clear list of members and dues." });
    expect(ok[projectId].status).toBe("in-progress");
    for (const p of projects.projects.projects) expect(JSON.stringify(p)).not.toMatch(/internship|job application/i);
  });

  it("loads proof saved before step tracking, keeping write-ups, links and files", async () => {
    const projects = await runProjects(await row(LEGACY));
    const [a, b] = projects.projects.projects.map((p) => p.id);
    await upload(LEGACY, "legacy-file");
    // The shape saved by earlier versions: no stepsDone, no archive.
    const old = {
      projectsId: projects.id,
      items: {
        [a]: { status: "done", note: NOTE, link: "https://example.com/old", uploadIds: ["legacy-file"], updatedAt: now },
        [b]: { status: "in-progress", note: "Started on it.", link: null, uploadIds: [], updatedAt: now },
      },
    };
    await db.update(schema.profiles).set({ projectProof: old }).where(eq(schema.profiles.id, LEGACY));

    const view = await proofFor(await row(LEGACY), projects);
    expect(view[a]).toMatchObject({ status: "done", note: NOTE, link: "https://example.com/old", uploadIds: ["legacy-file"], stepsDone: [] });
    expect(view[a].files.map((f) => f.id)).toEqual(["legacy-file"]);
    expect(view[b]).toMatchObject({ status: "in-progress", note: "Started on it.", stepsDone: [] });

    // Saving steps on an old record keeps everything else.
    const saved = await updateProof(await row(LEGACY), { projectId: a, stepsDone: [0] });
    expect(saved[a]).toMatchObject({ status: "done", note: NOTE, link: "https://example.com/old", uploadIds: ["legacy-file"], stepsDone: [0] });
    expect(saved[b]).toMatchObject({ note: "Started on it.", stepsDone: [] });
    expect((await completedProjects(await row(LEGACY))).map((p) => p.title)).toEqual([projects.projects.projects[0].title]);
  });

  it("starting a project or ticking steps never completes it, and steps persist", async () => {
    const projects = await runProjects(await row(ADULT));
    const p = projects.projects.projects[projects.projects.projects.length - 1];
    const started = await updateProof(await row(ADULT), { projectId: p.id, status: "in-progress" });
    expect(started[p.id].status).toBe("in-progress");

    const all = p.steps.map((_, i) => i);
    const ticked = await updateProof(await row(ADULT), { projectId: p.id, stepsDone: [2, 0, 0, ...all] });
    expect(ticked[p.id]).toMatchObject({ status: "in-progress", stepsDone: all });
    await expect(updateProof(await row(ADULT), { projectId: p.id, status: "done" })).rejects.toThrow(/Add some proof/);
    await expect(updateProof(await row(ADULT), { projectId: p.id, stepsDone: [p.steps.length] })).rejects.toThrow(/step/);

    // A fresh read (a refresh or a new session) has the same steps.
    expect((await proofFor(await row(ADULT), await latestProjects(ADULT)))[p.id].stepsDone).toEqual(all);
  });

  it("ticking a step on a project not started yet starts it", async () => {
    const projects = await runProjects(await row(CHILD));
    const p = projects.projects.projects[projects.projects.projects.length - 1];
    const view = await updateProof(await row(CHILD), { projectId: p.id, stepsDone: [1] });
    expect(view[p.id]).toMatchObject({ status: "in-progress", stepsDone: [1] });
  });

  it("only accepts career paths the person actually has", async () => {
    await expect(runProjects(await row(SWITCHER), { pathId: "astronaut" })).rejects.toThrow(ProofError);
    await expect(runProjects(await row(SWITCHER), { pathId: "astronaut" })).rejects.toThrow(/isn't in your list/);
    expect(await analysesCount(SWITCHER)).toBe(0);
  });

  it("doesn't make duplicate project lists on refresh or double clicks", async () => {
    const r = await row(SWITCHER);
    const [x, y] = await Promise.all([runProjects(r, { pathId: "shop-assistant" }), runProjects(r, { pathId: "shop-assistant" })]);
    expect(x.id).toBe(y.id);
    expect((await runProjects(await row(SWITCHER), { pathId: "shop-assistant" })).id).toBe(x.id);
    expect((await runProjects(await row(SWITCHER))).id).toBe(x.id);
    expect(await analysesCount(SWITCHER)).toBe(1);
  });

  it("shows only finished projects with proof on the profile, and keeps them after switching path", async () => {
    const first = await runProjects(await row(SWITCHER), { pathId: "shop-assistant" });
    const [a, b] = first.projects.projects.map((p) => p.id);
    await updateProof(await row(SWITCHER), { projectId: a, note: NOTE, status: "done" });
    await updateProof(await row(SWITCHER), { projectId: b, note: "Only started this one so far, nothing to show yet." });
    const before = await completedProjects(await row(SWITCHER));
    expect(before.map((p) => p.title)).toEqual([first.projects.projects[0].title]);
    expect(before[0]).toMatchObject({ note: NOTE, pathTitle: "Shop assistant" });

    const second = await runProjects(await row(SWITCHER), { pathId: "office-assistant" });
    expect(second.id).not.toBe(first.id);
    const view = await proofFor(await row(SWITCHER), second);
    expect(Object.values(view).every((e) => e.status === "not-started")).toBe(true);
    const after = await completedProjects(await row(SWITCHER));
    expect(after.map((p) => [p.title, p.pathTitle])).toEqual([[first.projects.projects[0].title, "Shop assistant"]]);

    // Finishing a project on the new list adds to the old one.
    await updateProof(await row(SWITCHER), { projectId: second.projects.projects[0].id, note: NOTE, status: "done" });
    expect((await completedProjects(await row(SWITCHER))).length).toBe(2);
  });

  it("gives each career path its own projects when two are asked for at the same time", async () => {
    const r = await row(PARALLEL);
    const [shop, office, shopAgain] = await Promise.all([
      runProjects(r, { pathId: "shop-assistant" }),
      runProjects(r, { pathId: "office-assistant" }),
      runProjects(r, { pathId: "shop-assistant" }),
    ]);
    expect(shop.pathId).toBe("shop-assistant");
    expect(office.pathId).toBe("office-assistant");
    expect(shop.id).not.toBe(office.id);
    expect(shopAgain.id).toBe(shop.id); // same path at the same time shares one run
    expect(await analysesCount(PARALLEL)).toBe(2);
    // An invalid path in the same burst is still refused and doesn't block the others.
    const [bad, ok] = await Promise.allSettled([runProjects(r, { pathId: "astronaut" }), runProjects(r, { pathId: "office-assistant" })]);
    expect(bad.status).toBe("rejected");
    expect(ok.status === "fulfilled" && ok.value.pathId).toBe("office-assistant");
  });

  it("keeps every finished project after many career switches, with no cap", async () => {
    const OLD = 30;
    const archive = Array.from({ length: OLD }, (_, i) => ({
      projectsId: `old-list-${i}`,
      projectId: `old-project-${i}`,
      pathTitle: "Shop assistant",
      title: `Old project ${i}`,
      summary: "A finished project from an earlier list.",
      skills: ["Customer service"],
      entry: { status: "done", note: NOTE, link: null, uploadIds: [], stepsDone: [], updatedAt: now },
    }));
    await db.update(schema.profiles).set({ projectProof: { projectsId: "old-list-0", items: {}, archive } }).where(eq(schema.profiles.id, MANY));
    expect((await completedProjects(await row(MANY))).length).toBe(OLD);

    // Switch back and forth, finishing one project on each list.
    let finished = OLD;
    for (const pathId of ["shop-assistant", "office-assistant", "shop-assistant", "office-assistant"]) {
      const list = await runProjects(await row(MANY), { pathId, force: true });
      await updateProof(await row(MANY), { projectId: list.projects.projects[0].id, note: NOTE, status: "done" });
      finished++;
      expect((await completedProjects(await row(MANY))).length).toBe(finished);
    }
    const titles = (await completedProjects(await row(MANY))).map((p) => p.title);
    for (let i = 0; i < OLD; i++) expect(titles).toContain(`Old project ${i}`);
  });
});
