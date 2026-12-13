import { describe, expect, it } from "vitest";
import { careerInterestAreas } from "@/lib/experience/sections";
import { catalogue, opportunityTypes } from "./catalogue";
import { allowedForAge, matchOpportunities, type MatchInput } from "./match";

const input = (over: Partial<MatchInput> = {}): MatchInput => ({
  paths: [{ id: "teaching-assistant", title: "Teaching assistant", area: "Education and training", gaps: ["Lesson planning"], skills: ["Written and spoken communication"] }],
  skills: ["Written and spoken communication", "Customer service"],
  interests: [],
  ageBand: "18-24",
  ...over,
});

describe("sample catalogue", () => {
  it("has unique ids, valid areas and every type, and uses only fictional organisation names", () => {
    expect(new Set(catalogue.map((o) => o.id)).size).toBe(catalogue.length);
    for (const o of catalogue) {
      expect(o.id.startsWith("s-")).toBe(true);
      expect(o.org).toMatch(/^(Example|Sample) /);
      for (const a of o.areas) expect(careerInterestAreas).toContain(a);
      expect(JSON.stringify(o)).not.toMatch(/₦|naira|salary|\$\d/i);
      // One-word tags like "planning" or "design" match too broadly.
      for (const tag of o.skills) expect(["planning", "design", "care", "technical", "repair"]).not.toContain(tag);
    }
    for (const t of opportunityTypes) expect(catalogue.some((o) => o.type === t)).toBe(true);
    for (const a of careerInterestAreas) expect(catalogue.some((o) => (o.areas as string[]).includes(a))).toBe(true);
  });
});

describe("matchOpportunities", () => {
  it("ranks listings in the person's path area first and explains each match", () => {
    const out = matchOpportunities(input());
    expect(out[0].areas).toContain("Education and training");
    expect(out[0].pathId).toBe("teaching-assistant");
    const course = out.find((o) => o.id === "s-teaching-course")!;
    expect(course.reasons.map((r) => r.kind)).toEqual(["path", "builds", "uses"]);
    expect(course.reasons[1].text).toContain("Lesson planning");
    for (const o of out) expect(o.reasons.length).toBeGreaterThan(0);
  });

  it("matches skills on all their meaningful words, not one shared word", () => {
    const out = matchOpportunities(input({ skills: ["Event planning"] }));
    const programme = out.find((o) => o.id === "s-youth-volunteers")!;
    expect(programme.reasons.find((r) => r.kind === "builds")).toBeUndefined();
    expect(programme.reasons.find((r) => r.kind === "uses")?.text).toContain("Event planning");
    expect(out.find((o) => o.id === "s-teaching-assistant")!.reasons.find((r) => r.kind === "uses")).toBeUndefined();
    // Sample tags are specific enough that a gap only matches listings that really build it.
    const lesson = matchOpportunities(input()).filter((o) => o.reasons.some((r) => r.kind === "builds"));
    for (const o of lesson) expect(o.skills).toContain("lesson planning");
  });

  it("leaves out listings with nothing to do with the person", () => {
    const out = matchOpportunities(input());
    expect(out.some((o) => o.id === "s-solar-apprentice")).toBe(false);
  });

  it("shows under-16s only open training, mentors, communities and church groups", () => {
    const out = matchOpportunities(input({ ageBand: "under-16" }));
    expect(out.length).toBeGreaterThan(0);
    for (const o of out) {
      expect(["training", "mentor", "community", "church", "scholarship"]).toContain(o.type);
      expect(o.minAge).toBe("any");
    }
  });

  it("shows 16 to 17 year olds nothing marked 18+, but does allow supervised work", () => {
    const teen = input({ ageBand: "16-17", paths: [{ id: "shop", title: "Shop assistant", area: "Sales and business development", gaps: [], skills: ["Customer service"] }] });
    const out = matchOpportunities(teen);
    expect(out.every((o) => o.minAge !== "18+")).toBe(true);
    expect(out.some((o) => o.id === "s-weekend-shop")).toBe(true);
    expect(allowedForAge(catalogue.find((o) => o.id === "s-sales-assistant")!, "16-17")).toBe(false);
  });

  it("falls back to interests when there are no career paths", () => {
    const out = matchOpportunities(input({ paths: [], skills: ["Bookkeeping"], interests: ["Finance and accounting"] }));
    expect(out.some((o) => o.id === "s-bookkeeping" && o.reasons.some((r) => r.kind === "interest"))).toBe(true);
    // Once there are career paths, an interest alone isn't enough.
    const withPath = matchOpportunities(input({ skills: [], interests: ["Trades and hands-on technical work"] }));
    expect(withPath.some((o) => o.id === "s-solar-apprentice")).toBe(false);
  });
});
