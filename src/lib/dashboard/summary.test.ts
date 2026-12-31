import { describe, expect, it } from "vitest";
import { catalogue } from "@/lib/opportunities/catalogue";
import { briefly, COMPLETION_NOTE, completionLabel, completionSteps, dashboardOpportunity, encouragement } from "./summary";

const empty = { hasBasics: false, activities: 0, preferences: false, skills: 0, confirmed: 0, careers: false, roadmap: false, projectsStarted: 0 };

describe("completionSteps", () => {
  it("is all not done for a new person", () => {
    const steps = completionSteps(empty);
    expect(steps).toHaveLength(8);
    expect(steps.every((s) => !s.done)).toBe(true);
  });

  it("marks only what the person has actually done", () => {
    const steps = completionSteps({ ...empty, hasBasics: true, activities: 3, skills: 5 });
    expect(steps.filter((s) => s.done).map((s) => s.id)).toEqual(["basics", "activities", "skills"]);
  });
});

describe("encouragement", () => {
  it("follows the person's stage and never quotes numbers", () => {
    const start = encouragement({ ...empty, roadmapDone: false });
    const later = encouragement({ ...empty, activities: 2, skills: 4, confirmed: 2, careers: true, roadmap: true, projectsStarted: 1, roadmapDone: false });
    expect(start).not.toEqual(later);
    expect(start + later).not.toMatch(/\d/);
  });
});

describe("briefly", () => {
  it("keeps the first sentence", () => {
    expect(briefly("You sell every week. You also design flyers.")).toBe("You sell every week.");
  });

  it("cuts a long sentence at a word boundary", () => {
    const out = briefly("word ".repeat(60).trim() + ".", 40);
    expect(out.length).toBeLessThanOrEqual(41);
    expect(out.endsWith("…")).toBe(true);
  });
});

describe("completion wording", () => {
  it("names the SkillBridge journey steps, not skills or employability", () => {
    expect(completionLabel(3, 8)).toBe("3 of 8 SkillBridge journey steps complete");
    expect(COMPLETION_NOTE).toMatch(/journey/);
    expect(COMPLETION_NOTE).toMatch(/isn't a measure of your skills or employability/);
  });
});

describe("dashboardOpportunity", () => {
  const listing = { ...catalogue[0], reasons: [{ text: "Uses your sales skills" }] };

  it("labels every catalogue listing a sample", () => {
    for (const o of catalogue) expect(dashboardOpportunity({ ...o, reasons: [] }, "Type").sample).toBe(true);
  });

  it("still labels it a sample when it has an application link", () => {
    expect(dashboardOpportunity({ ...listing, applyUrl: "https://example.com/apply" }, "Church").sample).toBe(true);
  });

  it("keeps the first match reason", () => {
    expect(dashboardOpportunity(listing, "Church").reason).toBe("Uses your sales skills");
  });
});
