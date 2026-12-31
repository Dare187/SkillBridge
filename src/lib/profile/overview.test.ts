import { describe, expect, it } from "vitest";
import { emptyActivityAnswers } from "@/lib/activities/schema";
import { emptyExperience } from "@/lib/experience/schema";
import { ratingQuestions } from "@/lib/preferences/questions";
import { scorePreferences } from "@/lib/preferences/scoring";
import { activityLabels, experienceGroups, preferencesSummary, profileCompleteness, skillsSummary } from "./overview";

describe("profile overview", () => {
  it("lists confirmed skills and counts the ones still to check", () => {
    const out = skillsSummary([
      { id: "a", name: "Selling", type: "demonstrated", confirmed: true },
      { id: "b", name: "Design", type: "inferred", confirmed: false },
      { id: "c", name: "Teamwork", type: "self-reported", confirmed: true },
    ]);
    expect(out).toEqual({ total: 3, confirmed: [{ id: "a", name: "Selling", type: "demonstrated" }, { id: "c", name: "Teamwork", type: "self-reported" }], toReview: 1 });
    expect(skillsSummary([])).toEqual({ total: 0, confirmed: [], toReview: 0 });
  });

  it("summarises up to three leading work preferences and the setting", () => {
    expect(preferencesSummary(null)).toBeNull();
    const all5 = scorePreferences({ scale: Object.fromEntries(ratingQuestions.map((q) => [q.id, 5])), setting: "remote" });
    const out = preferencesSummary(all5)!;
    expect(out.top.length).toBe(3);
    expect(out.setting).toBe("Working from home or anywhere with internet");
    const all1 = scorePreferences({ scale: Object.fromEntries(ratingQuestions.map((q) => [q.id, 1])), setting: "office" });
    expect(preferencesSummary(all1)!.top).toEqual([]);
  });

  it("groups education and experience, leaving out empty sections", () => {
    const exp = { ...emptyExperience(), education: [{ id: "1", title: "WAEC", organisation: "Example School", period: "2022", description: "" }], community: [{ id: "2", title: "Youth secretary", organisation: "", period: "", description: "x" }] };
    expect(experienceGroups(exp)).toEqual([
      { key: "education", title: "Education", entries: [{ title: "WAEC", organisation: "Example School", period: "2022" }] },
      { key: "community", title: "Community involvement", entries: [{ title: "Youth secretary", organisation: "", period: "" }] },
    ]);
    expect(experienceGroups(emptyExperience())).toEqual([]);
  });

  it("lists ticked activities and typed ones, shortening long typed entries", () => {
    const answers = { ...emptyActivityAnswers(), selected: ["selling"], own: { work: "I help at my mum's shop", hobbies: "x".repeat(80) } } as Parameters<typeof activityLabels>[0];
    const out = activityLabels(answers);
    expect(out[0]).toBe("Selling");
    expect(out).toContain("I help at my mum's shop");
    expect(out.find((t) => t.startsWith("xxx"))!.length).toBe(58);
  });

  it("counts what's filled in and points to the next missing part", () => {
    const none = profileCompleteness({ basics: false, background: false, skillsConfirmed: 0, preferences: false, interests: false, evidence: false, proofDone: 0 });
    expect(none).toMatchObject({ done: 0, total: 7, percent: 0, next: { id: "basics" } });
    expect(none.next!.href).toContain("from=profile");
    const some = profileCompleteness({ basics: true, background: true, skillsConfirmed: 2, preferences: false, interests: true, evidence: true, proofDone: 0 });
    expect(some).toMatchObject({ done: 5, percent: 71, next: { id: "preferences" } });
    const all = profileCompleteness({ basics: true, background: true, skillsConfirmed: 1, preferences: true, interests: true, evidence: true, proofDone: 1 });
    expect(all).toMatchObject({ done: 7, percent: 100, next: null });
  });
});
