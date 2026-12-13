import { describe, expect, it } from "vitest";
import { activities, activityGroups } from "./catalog";
import { activityAnswersSchema, activitySources, ownEntries } from "./schema";
import { activityCount, discoveryReadiness } from "@/lib/discovery/readiness";
import { emptyAbout } from "@/lib/about/schema";
import { emptyExperience } from "@/lib/experience/schema";
import { buildDemoAnalysis } from "@/lib/skills/demo";
import type { EvidenceSource } from "@/lib/skills/sources";
import { validateSkillAnalysis } from "@/lib/skills/validate";

describe("activity groups", () => {
  it("puts every activity in a known group", () => {
    const ids = new Set(activityGroups.map((g) => g.id));
    for (const a of activities) expect(ids.has(a.group)).toBe(true);
  });

  it("covers education, informal work, side businesses, hobbies and volunteering", () => {
    const has = (group: string, id: string) => activities.some((a) => a.group === group && a.id === id);
    expect(has("education", "studying")).toBe(true);
    expect(has("work", "casual")).toBe(true);
    expect(has("business", "business")).toBe(true);
    expect(has("hobbies", "hobby")).toBe(true);
    expect(has("community", "volunteer")).toBe(true);
    for (const g of activityGroups) expect(activities.some((a) => a.group === g.id)).toBe(true);
  });

  it("accepts answers to the new cards and turns them into evidence the analysis can use", () => {
    const answers = activityAnswersSchema.parse({
      selected: ["business", "casual"],
      answers: { "business.ran": ["keeping-accounts", "marketing-and-finding-customers"], "casual.duties": ["handling-money", "serving-customers"] },
      notes: {},
    });
    const sources: EvidenceSource[] = activitySources(answers).map((s) => ({ ...s, concrete: false }));
    expect(sources.map((s) => s.text).join(" ")).toMatch(/Keeping accounts/);
    const result = validateSkillAnalysis(buildDemoAnalysis(sources), sources);
    expect(result?.analysis.skills.length).toBeGreaterThan(0);
    // Ticked cards and tapped answers are never proof on their own.
    for (const s of result!.analysis.skills) expect(s.type).not.toBe("demonstrated");
  });

  it("finds skills from studying and side-business answers in demo mode", () => {
    const answers = activityAnswersSchema.parse({
      selected: ["studying", "business"],
      answers: { "studying.work": ["group-projects", "presentations"], "business.ran": ["keeping-accounts"] },
      notes: {},
    });
    const sources: EvidenceSource[] = activitySources(answers).map((s) => ({ ...s, concrete: false }));
    const names = validateSkillAnalysis(buildDemoAnalysis(sources), sources)!.analysis.skills.map((s) => s.name);
    expect(names).toEqual(expect.arrayContaining(["Teamwork", "Bookkeeping and budgeting"]));
  });

  it("lets people type something that isn't listed, and counts it as an activity", () => {
    const answers = activityAnswersSchema.parse({ selected: [], answers: {}, notes: {}, own: { hobbies: "I bake cakes and sell them at church events", work: "  " } });
    expect(ownEntries(answers)).toBe(1);
    expect(activityCount(answers)).toBe(1);
    const sources = activitySources(answers);
    expect(sources).toEqual([expect.objectContaining({ id: "own:hobbies", kind: "note", text: "I bake cakes and sell them at church events" })]);
    expect(discoveryReadiness(emptyExperience(), answers, { ...emptyAbout(), ageBand: "18-24" }).ready).toBe(true);
  });

  it("rejects unknown groups and over-long text", () => {
    expect(activityAnswersSchema.safeParse({ selected: [], own: { nope: "x" } }).success).toBe(false);
    expect(activityAnswersSchema.safeParse({ selected: [], own: { work: "x".repeat(301) } }).success).toBe(false);
  });

  it("still reads answers saved before typed entries existed", () => {
    expect(activityAnswersSchema.parse({ selected: ["selling"], answers: {}, notes: {} }).own).toBeUndefined();
  });
});
