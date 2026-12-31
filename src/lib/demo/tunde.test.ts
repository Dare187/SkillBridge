import { describe, expect, it } from "vitest";
import { tundeProfile } from "./tunde";

describe("Tunde demo profile", () => {
  it("parses against the real schemas and is marked as demo", () => {
    const p = tundeProfile();
    expect(p.about.demo).toBe(true);
    expect(p.about.name).toContain("demo");
    expect(p.activities.selected).toEqual(["selling", "design", "social", "events"]);
  });
});

import { buildDemoAnalysis } from "@/lib/skills/demo";
import { collectSources } from "@/lib/skills/sources";
import { validateSkillAnalysis } from "@/lib/skills/validate";

describe("Tunde through the rule-based demo engine", () => {
  const p = tundeProfile();
  const sources = collectSources({ ageBand: p.about.ageBand, experience: p.experience, activities: p.activities, links: [], documents: [], images: [], accounts: [] });
  const result = validateSkillAnalysis(buildDemoAnalysis(sources), sources)!;
  const names = result.analysis.skills.map((s) => s.name);

  it("finds the skills in the demo script", () => {
    for (const s of result.analysis.skills) console.log("TUNDE", s.name, "<=", s.evidence.map((e) => e.quote).join(" / "));
    expect(names).toEqual(expect.arrayContaining(["Graphic design", "Customer relationship management"]));
    expect(names.some((n) => /sales|selling/i.test(n))).toBe(true);
    expect(names.some((n) => /social media/i.test(n))).toBe(true);
    expect(names.some((n) => /communication/i.test(n))).toBe(true);
    expect(names.some((n) => /event/i.test(n))).toBe(true);
  });
});
