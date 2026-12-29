import { describe, expect, it } from "vitest";
import { emptyActivityAnswers } from "@/lib/activities/schema";
import { emptyExperience } from "@/lib/experience/schema";
import { inputHash } from "@/lib/server/skills-service";
import { buildDemoAnalysis } from "./demo";
import { skillDecisionSchema, skillReviewActionSchema } from "./schema";
import { collectSources, type DiscoveryInput } from "./sources";
import { validateSkillAnalysis } from "./validate";

const base: DiscoveryInput = {
  ageBand: "18-24",
  experience: emptyExperience(),
  activities: { ...emptyActivityAnswers(), selected: ["selling"] },
  links: [],
  documents: [],
  images: [],
  accounts: [],
};
const example = "I served customers at my aunt's shop every Saturday for a year and handled the daily cash takings.";

describe("evidence added on the skills page", () => {
  it("accepts up to three real examples and rejects empty or too-short ones", () => {
    expect(skillReviewActionSchema.safeParse({ action: "evidence", skillId: "customer-service", texts: [example] }).success).toBe(true);
    expect(skillReviewActionSchema.safeParse({ action: "evidence", skillId: "customer-service", texts: ["yes"] }).success).toBe(false);
    expect(skillReviewActionSchema.safeParse({ action: "evidence", skillId: "x", texts: [example, example, example, example] }).success).toBe(false);
    expect(skillDecisionSchema.parse({ status: "confirmed" }).addedEvidence).toBeUndefined();
  });

  it("is read by the analysis as the person's own written example", () => {
    const sources = collectSources({ ...base, addedEvidence: [{ skillId: "customer-service", skillName: "Customer service", text: example }] });
    expect(sources).toContainEqual(expect.objectContaining({ id: "added:customer-service:0", kind: "entry", concrete: true, text: example }));
  });

  it("can turn a self-reported skill into a demonstrated one, quoting the example", () => {
    const sources = collectSources({ ...base, addedEvidence: [{ skillId: "customer-service", skillName: "Customer service", text: example }] });
    const skill = validateSkillAnalysis(buildDemoAnalysis(sources), sources)!.analysis.skills.find((s) => s.name === "Customer service")!;
    expect(skill.type).toBe("demonstrated");
    expect(skill.evidence.some((e) => e.sourceId === "added:customer-service:0")).toBe(true);
  });

  it("marks the analysis out of date only when evidence is added", () => {
    expect(inputHash({ ...base, addedEvidence: [] })).toBe(inputHash(base));
    expect(inputHash({ ...base, addedEvidence: [{ skillId: "a", skillName: "A", text: example }] })).not.toBe(inputHash(base));
  });
});
