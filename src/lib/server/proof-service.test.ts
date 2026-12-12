import { beforeAll, describe, expect, it, vi } from "vitest";

vi.stubEnv("PGLITE_DATA_DIR", "memory://");
vi.stubEnv("DATABASE_URL", "");
vi.stubEnv("SKILLBRIDGE_AI_MODE", "demo");

const { getDb, schema } = await import("@/lib/db");
const { eq } = await import("drizzle-orm");
const { proofFor, runProjects, updateProof, ProofError } = await import("./proof-service");
const db = await getDb();

const ADULT = "33333333-3333-4333-8333-333333333333";
const CHILD = "44444444-4444-4444-8444-444444444444";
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

beforeAll(async () => {
  await db.insert(schema.profiles).values({ id: ADULT, createdAt: now, updatedAt: now, about: { ageBand: "18-24", guardianConsent: null } });
  await db.insert(schema.profiles).values({ id: CHILD, createdAt: now, updatedAt: now, about: { ageBand: "under-16", guardianConsent: null } });
  await db.insert(schema.analyses).values([careers(ADULT), careers(CHILD)]);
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
});
