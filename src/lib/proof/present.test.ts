import { describe, expect, it } from "vitest";
import { demonstrates, proofStats, trustedPathId } from "./present";
import { proofEntrySchema, projectProofSchema } from "./schema";

describe("proof presentation", () => {
  it("says what a project shows using only its checked skills", () => {
    expect(demonstrates({ skills: [{ skill: "Customer service", skillKind: "have" }, { skill: "Spreadsheets", skillKind: "gap" }] })).toBe(
      "Shows you can use customer service, and that you're building spreadsheets.",
    );
    expect(demonstrates({ skills: [{ skill: "Selling", skillKind: "have" }, { skill: "Teamwork", skillKind: "have" }] })).toBe("Shows you can use selling and teamwork in real work.");
    expect(demonstrates({ skills: [{ skill: "Budgeting", skillKind: "gap" }] })).toBe("Shows you're building budgeting.");
  });

  it("counts only projects that are done and have proof", () => {
    const projects = [{ id: "a" }, { id: "b" }, { id: "c" }];
    const proof = {
      a: { status: "done" as const, note: "x".repeat(40), link: null, uploadIds: [] },
      b: { status: "done" as const, note: "", link: null, uploadIds: [] },
      c: { status: "in-progress" as const, note: "", link: null, uploadIds: [] },
    };
    expect(proofStats(projects, proof)).toEqual({ total: 3, done: 1, started: 1, percent: 33 });
  });

  it("trusts a path from the URL only if it is one of the person's own", () => {
    const paths = [{ id: "shop-assistant" }];
    expect(trustedPathId("shop-assistant", paths)).toBe("shop-assistant");
    expect(trustedPathId("astronaut", paths)).toBeNull();
    expect(trustedPathId(null, paths)).toBeNull();
  });

  it("reads records saved before steps and the archive existed", () => {
    expect(proofEntrySchema.parse({ status: "done", note: "n", link: "https://e.com", uploadIds: ["f"], updatedAt: null })).toMatchObject({ stepsDone: [], link: "https://e.com", uploadIds: ["f"] });
    expect(projectProofSchema.parse({ projectsId: "p", items: {} })).toEqual({ projectsId: "p", items: {}, archive: [] });
  });
});
