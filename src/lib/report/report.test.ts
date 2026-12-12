import { describe, expect, it } from "vitest";
import type { CareerPath } from "@/lib/careers/schema";
import { emptyExperience } from "@/lib/experience/schema";
import { buildReport, nextSteps, startingPoint, type ReportInput } from "./build";

const path = (id: string, over: Partial<CareerPath> = {}): CareerPath => ({
  id,
  title: `Role ${id}`,
  area: "Data and analysis",
  summary: "A summary of the role.",
  whyFit: "Why it fits this person.",
  styleFit: "How it fits their style.",
  matchedSkills: [{ skillId: "s1", how: "Uses it daily" }],
  gaps: [{ name: "Spreadsheets", importance: "essential", type: "technical", why: "Needed for reports", howToBuild: "Take a free course and practise." }],
  entryRoutes: ["Start as an assistant"],
  readiness: "some-groundwork",
  matchesInterest: false,
  responsibilities: [],
  industries: [],
  difficulty: { level: "moderate", reason: "Some learning needed." },
  opportunities: null,
  suitability: { total: 60, parts: [] },
  future: null,
  ...over,
});

const input = (over: Partial<ReportInput> = {}): ReportInput => ({
  ageBand: "18-24",
  experience: emptyExperience(),
  preferences: null,
  skills: [{ id: "s1", name: "Customer service", category: "Communication and interpersonal", type: "demonstrated", level: "intermediate", confirmed: true, hidden: false, transferableTo: null, explanation: "x", application: "independent", confidence: "medium", confidenceScore: 55, sources: ["Informal work: Shop"] }],
  insights: null,
  careers: null,
  roadmaps: [],
  progress: {},
  proofDone: 0,
  savedOpportunities: 0,
  ...over,
});

describe("startingPoint", () => {
  it("picks the highest score, then the easier move on a tie", () => {
    expect(startingPoint([path("a", { suitability: { total: 55, parts: [] } }), path("b", { suitability: { total: 70, parts: [] } })])!.path.id).toBe("b");
    const tie = [path("a", { difficulty: { level: "high", reason: "r" } }), path("b", { difficulty: { level: "low", reason: "r" } })];
    expect(startingPoint(tie)!.path.id).toBe("b");
    expect(startingPoint([])).toBeNull();
  });
});

describe("nextSteps", () => {
  it("gives three to five steps, starting with a roadmap when none exists", () => {
    const steps = nextSteps(input(), path("a"));
    expect(steps.length).toBeGreaterThanOrEqual(3);
    expect(steps.length).toBeLessThanOrEqual(5);
    expect(steps[0].title).toContain("90-day roadmap");
    expect(steps.some((s) => s.title.includes("spreadsheets"))).toBe(true);
  });

  it("asks to check unreviewed skills first", () => {
    const skills = [{ ...input().skills[0], confirmed: false }];
    expect(nextSteps(input({ skills }), path("a"))[0].href).toBe("/skills");
  });
});

describe("buildReport", () => {
  it("groups skills by the eight categories and lists what's missing", () => {
    const r = buildReport(input());
    expect(r.strengths.byCategory.map((c) => c.category)).toEqual(["Communication and interpersonal"]);
    expect(r.missing).toEqual(["preferences", "insights", "careers"]);
    expect(r.startingPoint).toBeNull();
  });
});
