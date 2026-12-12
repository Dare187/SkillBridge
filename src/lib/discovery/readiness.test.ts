import { describe, expect, it } from "vitest";
import { emptyAbout } from "@/lib/about/schema";
import { emptyActivityAnswers } from "@/lib/activities/schema";
import { emptyExperience, experienceSchema } from "@/lib/experience/schema";
import { discoveryReadiness } from "./readiness";

const adult = { ageBand: "18-24" as const, guardianConsent: null };
const interested = () => experienceSchema.parse({ careerInterests: { areas: ["Entrepreneurship"] } });

describe("discovery readiness", () => {
  it("is not ready when nothing is filled in", () => {
    const r = discoveryReadiness(emptyExperience(), emptyActivityAnswers(), emptyAbout());
    expect(r.problems.map((p) => p.section)).toEqual(["overall", "careerInterests", "about"]);
  });

  it("is ready with one activity card and an interest, no typing needed", () => {
    const r = discoveryReadiness(interested(), { selected: ["selling"], answers: {}, notes: {} }, adult);
    expect(r).toEqual({ ready: true, problems: [] });
  });

  it("needs a note when only 'Other activities' is selected", () => {
    const r = discoveryReadiness(interested(), { selected: ["other"], answers: {}, notes: {} }, adult);
    expect(r.problems.map((p) => p.section)).toEqual(["overall", "activities"]);
    expect(discoveryReadiness(interested(), { selected: ["other"], answers: {}, notes: { other: "I run a youth choir" } }, adult).ready).toBe(true);
  });

  it("is ready with a written story instead of activities", () => {
    const exp = experienceSchema.parse({
      informalWork: [{ id: "e1", title: "Phone repairs", description: "I fix phones for people in my area every weekend." }],
      careerInterests: { notes: "Something with tech" },
    });
    expect(discoveryReadiness(exp, emptyActivityAnswers(), adult).ready).toBe(true);
  });
});
