import { describe, expect, it } from "vitest";
import { buildSkills, compareRows, fitExplanation, fitLabel, haveSkills, topPaths } from "./present";
import type { CareerPath } from "./schema";

const part = (key: string, score: number, insufficient = false) => ({ key, score, note: "", insufficient }) as NonNullable<CareerPath["suitability"]>["parts"][number];
const p = (id: string, total: number | null, over: Partial<CareerPath> = {}): CareerPath => ({
  id,
  title: id,
  area: "Customer support and operations",
  summary: "A role.",
  whyFit: "You already serve customers. You also keep records.",
  styleFit: "You like people.",
  matchedSkills: [{ skillId: "cs", how: "Core of the job." }, { skillId: "gone", how: "Removed skill." }],
  gaps: [
    { name: "Spreadsheets", importance: "helpful", type: "technical", why: "Used for reports.", howToBuild: "Free course." },
    { name: "Phone etiquette", importance: "essential", type: "soft-skill", why: "Calls all day.", howToBuild: "Practise calls." },
  ],
  entryRoutes: ["Apply for entry-level roles in call centres. Then move up."],
  readiness: "strong-start",
  matchesInterest: true,
  responsibilities: [],
  industries: [],
  difficulty: { level: "low", reason: "" },
  opportunities: null,
  suitability: total === null ? null : { total, parts: [part("personality", 3, true), part("skills", 4), part("experience", 5), part("interests", 5), part("education", 2), part("opportunity", 3)] },
  future: null,
  ...over,
});
const skill = (id: string) => (id === "cs" ? { name: "Customer service" } : undefined);

describe("career paths, simple view", () => {
  it("shows at most three, best fit first, unscored last", () => {
    expect(topPaths([p("a", 60), p("b", null), p("c", 90), p("d", 75)]).map((x) => x.id)).toEqual(["c", "d", "a"]);
    expect(topPaths([p("a", null), p("b", 50)]).map((x) => x.id)).toEqual(["b", "a"]);
  });

  it("labels the indicative fit in plain words", () => {
    expect(fitLabel(85)?.label).toBe("Strong fit");
    expect(fitLabel(60)?.label).toBe("Good fit");
    expect(fitLabel(40)?.label).toBe("Possible fit");
    expect(fitLabel(null)).toBeNull();
  });

  it("explains the score from its strongest parts, ignoring parts without enough information", () => {
    expect(fitExplanation(p("a", 80))).toBe("Strongest on what you've actually done and your interests.");
    expect(fitExplanation(p("a", null))).toBeNull();
  });

  it("lists only skills still in the profile, and needed-to-start gaps first", () => {
    expect(haveSkills(p("a", 80), skill)).toEqual(["Customer service"]);
    expect(buildSkills(p("a", 80))).toEqual([{ name: "Phone etiquette", essential: true }, { name: "Spreadsheets", essential: false }]);
  });

  it("compares the same facts for every path", () => {
    const rows = compareRows([p("a", 85), p("b", 55, { matchesInterest: false, gaps: [] })], skill);
    const row = (label: string) => rows.find((r) => r.label === label)!.values;
    expect(row("Indicative fit")).toEqual(["85/100 · Strong fit", "55/100 · Possible fit"]);
    expect(row("Skills to build")).toEqual(["2 to build, 1 needed to start", "No big gaps"]);
    expect(row("In your interests")).toEqual(["Yes", "No"]);
    expect(row("A first step")[0]).toBe("Apply for entry-level roles in call centres.");
    for (const r of rows) expect(r.values).toHaveLength(2);
  });
});
