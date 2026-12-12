import { describe, expect, it } from "vitest";
import { emptyExperience, experienceReadiness, experienceSchema } from "./schema";

const entry = (overrides = {}) => ({
  id: "e1",
  title: "Ran the family shop",
  organisation: "Family business",
  period: "2019–2023",
  description: "Handled sales, restocked weekly and kept a record of daily takings.",
  ...overrides,
});

describe("experience schema", () => {
  it("fills defaults for an empty submission", () => {
    const exp = emptyExperience();
    expect(exp.education).toEqual([]);
    expect(exp.careerInterests).toEqual({ areas: [], notes: "" });
  });

  it("trims text and rejects missing titles and over-long text", () => {
    expect(experienceSchema.parse({ informalWork: [entry({ title: "  Shop  " })] }).informalWork[0].title).toBe("Shop");
    expect(experienceSchema.safeParse({ informalWork: [entry({ title: " " })] }).success).toBe(false);
    expect(experienceSchema.safeParse({ informalWork: [entry({ description: "x".repeat(2001) })] }).success).toBe(false);
  });

  it("rejects unknown career areas and too many entries", () => {
    expect(experienceSchema.safeParse({ careerInterests: { areas: ["Astronaut"] } }).success).toBe(false);
    const many = Array.from({ length: 11 }, (_, i) => entry({ id: `e${i}` }));
    expect(experienceSchema.safeParse({ hobbies: many }).success).toBe(false);
  });
});

describe("experience readiness", () => {
  it("is not ready when empty", () => {
    const r = experienceReadiness(emptyExperience());
    expect(r.ready).toBe(false);
    expect(r.problems.map((p) => p.section)).toEqual(["overall", "careerInterests"]);
  });

  it("needs a description for every entry", () => {
    const exp = experienceSchema.parse({
      informalWork: [entry()],
      hobbies: [entry({ id: "e2", title: "Football", description: "Fun" })],
      careerInterests: { areas: ["Entrepreneurship"] },
    });
    const r = experienceReadiness(exp);
    expect(r.ready).toBe(false);
    expect(r.problems).toHaveLength(1);
    expect(r.problems[0].section).toBe("hobbies");
  });

  it("is ready with one described entry and an interest", () => {
    const exp = experienceSchema.parse({ informalWork: [entry()], careerInterests: { notes: "Something with people" } });
    expect(experienceReadiness(exp)).toEqual({ ready: true, problems: [] });
  });
});
