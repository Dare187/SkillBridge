import { describe, expect, it } from "vitest";
import { buildDemoAnalysis } from "./demo";
import { buildSkillsUserMessage, SKILLS_SYSTEM_PROMPT } from "./prompt";
import type { EvidenceSource } from "./sources";
import { validateSkillAnalysis } from "./validate";

/** Damilare's example: one everyday sentence should reveal several real skills. */
const SHOP = "I help my mother sell goods in her shop, attend to customers, arrange products and keep records of daily sales.";
const sources: EvidenceSource[] = [{ id: "entry:shop", kind: "entry", label: "Your story: family shop", text: SHOP, concrete: true }];

describe("the family shop example", () => {
  const result = validateSkillAnalysis(buildDemoAnalysis(sources), sources)!;
  const names = result.analysis.skills.map((s) => s.name);

  it("finds customer service, communication, organisation and record keeping", () => {
    expect(names).toEqual(expect.arrayContaining(["Customer service", "Written and spoken communication", "Organisation", "Record keeping"]));
  });

  it("backs every skill with the person's own words", () => {
    for (const s of result.analysis.skills) for (const e of s.evidence) expect(SHOP.toLowerCase()).toContain(e.quote.toLowerCase().replace(/[.,]$/, ""));
    expect(result.removedClaims).toBe(0);
  });

  it("marks hidden and transferable skills", () => {
    const org = result.analysis.skills.find((s) => s.name === "Organisation")!;
    expect(org.hidden).toBe(true);
    expect(org.transferable).toBe(true);
    expect(org.transferableTo).toMatch(/admin/);
    expect(result.analysis.skills.find((s) => s.name === "Record keeping")!.hidden).toBe(false);
  });

  it("suggests skills to develop that they don't already have, and where their skills apply", () => {
    expect(result.analysis.skillsToDevelop.length).toBeGreaterThan(0);
    for (const g of result.analysis.skillsToDevelop) expect(names).not.toContain(g.name);
    expect(result.analysis.careerApplications.map((c) => c.title)).toContain("Customer service and communication");
  });

  it("drops skills to develop that repeat an identified skill", () => {
    const raw = buildDemoAnalysis(sources);
    raw.skillsToDevelop.push({ name: "Customer service", reason: "This one is already shown, so it must be removed." });
    const out = validateSkillAnalysis(raw, sources)!;
    expect(out.analysis.skillsToDevelop.map((g) => g.name)).not.toContain("Customer service");
  });

  it("asks the AI for hidden skills, transferable skills, gaps and simple language", () => {
    expect(SKILLS_SYSTEM_PROMPT).toMatch(/hidden skills/i);
    expect(SKILLS_SYSTEM_PROMPT).toMatch(/transferable/);
    expect(SKILLS_SYSTEM_PROMPT).toMatch(/skillsToDevelop/);
    expect(SKILLS_SYSTEM_PROMPT).toMatch(/simple, clear and encouraging/);
    expect(buildSkillsUserMessage(sources, { careerInterests: { areas: [], notes: "" } } as never, "16-17")).toContain(SHOP);
  });
});
