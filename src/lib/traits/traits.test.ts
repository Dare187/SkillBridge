import { describe, expect, it } from "vitest";
import type { InsightsInput } from "@/lib/insights/schema";
import { buildDemoTraits } from "./demo";
import { traitKeys, type ModelTraits } from "./schema";
import { capScore, validateTraits } from "./validate";

type Skill = InsightsInput["skills"][number];
const sk = (id: string, type: Skill["type"], category = "Communication and interpersonal", name = id): Skill => ({
  id, name, category, type, confirmed: true, addedByYou: false, explanation: "Shown in your story.",
});
const input = (skills: Skill[]): InsightsInput => ({
  skills,
  preferences: { dimensions: [], setting: { key: "office", label: "A shared workplace" } },
  ageBand: "18-24",
  interests: { areas: [], notes: "" },
});
const trait = (over: Partial<ModelTraits["traits"][number]> = {}): ModelTraits["traits"][number] => ({
  key: "communication", score: 5, interpretation: "You explain things to customers every day.", skillIds: ["a"], professionalUse: "Useful in support roles.", development: "Practise presenting.", ...over,
});
const raw = (traits: ModelTraits["traits"], over: Partial<ModelTraits> = {}): ModelTraits => ({
  traits, personalitySummary: "You are practical and good with people, based on what you've shared.", motivations: ["Helping people"], developmentAreas: ["Digital skills"], ...over,
});

describe("trait scores follow the evidence", () => {
  it("caps scores by how much has been shown", () => {
    expect(capScore(5, [])).toBeNull();
    expect(capScore(5, [sk("a", "self-reported"), sk("b", "self-reported"), sk("c", "self-reported")])).toBe(3);
    expect(capScore(5, [sk("a", "demonstrated")])).toBe(3);
    expect(capScore(5, [sk("a", "demonstrated"), sk("b", "self-reported")])).toBe(4);
    expect(capScore(5, [sk("a", "demonstrated"), sk("b", "demonstrated"), sk("c", "self-reported")])).toBe(5);
    expect(capScore(0, [sk("a", "demonstrated")])).toBeNull();
  });

  it("marks traits with no known evidence as not yet established, never low", () => {
    const out = validateTraits(raw([trait({ skillIds: ["ghost"] }), trait({ key: "leadership", score: 1, skillIds: [] })]), input([sk("a", "demonstrated")]))!;
    expect(out.profile.traits).toHaveLength(10);
    expect(out.profile.traits.map((t) => t.key)).toEqual([...traitKeys]);
    for (const t of out.profile.traits) expect(t.score).toBeNull();
    expect(out.profile.traits[2].interpretation).toMatch(/Not yet established/);
    expect(out.removed).toBe(1);
  });

  it("ignores AI-inferred skills and drops diagnostic or engagement language", () => {
    const out = validateTraits(
      raw([trait({ skillIds: ["a", "x"], interpretation: "You are clearly an extrovert." }), trait({ key: "creativity", score: 4, skillIds: ["a"], professionalUse: "Your 2,000 followers prove it." })], { personalitySummary: "Your personality type is ENFP." }),
      input([sk("a", "demonstrated"), sk("x", "inferred")]),
    )!;
    const comm = out.profile.traits.find((t) => t.key === "communication")!;
    expect(comm.skillIds).toEqual(["a"]);
    expect(comm.score).toBe(3);
    expect(comm.interpretation).not.toMatch(/extrovert/);
    expect(out.profile.traits.find((t) => t.key === "creativity")!.professionalUse).not.toMatch(/followers/);
    expect(out.profile.personalitySummary).not.toMatch(/ENFP/);
  });

  it("picks dominant and secondary strengths from scored traits only", () => {
    const skills = [sk("a", "demonstrated"), sk("b", "demonstrated"), sk("c", "demonstrated")];
    const out = validateTraits(
      raw([
        trait({ key: "communication", score: 5, skillIds: ["a", "b", "c"] }),
        trait({ key: "organisation", score: 4, skillIds: ["a", "b"] }),
        trait({ key: "leadership", score: 2, skillIds: ["a"] }),
      ]),
      input(skills),
    )!;
    expect(out.profile.dominant).toEqual(["communication", "organisation", "leadership"]);
    expect(out.profile.secondary).toEqual([]);
  });
});

describe("demo traits", () => {
  it("score only from shown or reported skills and pass validation", () => {
    const skills = [
      sk("customer-service", "demonstrated", "Communication and interpersonal", "Customer service"),
      sk("record-keeping", "demonstrated", "Analytical and cognitive", "Record keeping"),
      sk("negotiation", "inferred", "Leadership and management", "Negotiation"),
    ];
    const out = validateTraits(buildDemoTraits(input(skills)), input(skills))!;
    expect(out.profile.traits.find((t) => t.key === "leadership")!.score).toBeNull();
    expect(out.profile.traits.find((t) => t.key === "communication")!.score).toBeGreaterThan(0);
    expect(out.profile.dominant.length).toBeGreaterThan(0);
  });
});
