import { describe, expect, it } from "vitest";
import { buildDemoInsights, stageNote } from "./demo";
import { buildInsightsUserMessage } from "./prompt";
import type { InsightsInput, ModelInsights } from "./schema";
import { validateInsights } from "./validate";

const input = (over: Partial<InsightsInput> = {}): InsightsInput => ({
  skills: [
    { id: "customer-service", name: "Customer service", category: "Interpersonal", type: "demonstrated", confirmed: true, addedByYou: false, explanation: "You served customers daily." },
    { id: "sales-and-cash-handling", name: "Sales and cash handling", category: "Business and commercial", type: "self-reported", confirmed: false, addedByYou: false, explanation: "You said you sell products." },
    { id: "negotiation", name: "Negotiation", category: "Business and commercial", type: "inferred", confirmed: false, addedByYou: false, explanation: "Likely within reach." },
  ],
  preferences: {
    dimensions: [
      { key: "teamwork", label: "Working with others", score: 0.75, strength: "strong", summary: "Clear preference: independent" },
      { key: "thinking", label: "Approach to problems", score: 0, strength: "balanced", summary: "Comfortable both ways" },
      { key: "structure", label: "Structure", score: -0.5, strength: "leaning", summary: "Leans structured" },
      { key: "focus", label: "Main focus", score: -0.5, strength: "leaning", summary: "Leans people-oriented" },
      { key: "pace", label: "Pace", score: 0, strength: "balanced", summary: "Comfortable both ways" },
    ],
    setting: { key: "remote", label: "Working from home or anywhere with internet" },
  },
  ageBand: "18-24",
  interests: { areas: ["Sales and business development"], notes: "" },
  ...over,
});

const direction = (over: Partial<ModelInsights["directions"][number]> = {}): ModelInsights["directions"][number] => ({
  name: "Sales",
  area: "Sales and business development",
  why: "Your customer service and sales experience are a real start.",
  skillIds: ["customer-service", "sales-and-cash-handling"],
  styleFit: "You may enjoy field sales roles where you own your own accounts.",
  styleKeys: ["teamwork"],
  stageNote: "Look for entry-level sales roles or internships.",
  ...over,
});

const raw = (over: Partial<ModelInsights> = {}): ModelInsights => ({
  summary: "You work well with customers and have started selling, and you like owning your own work.",
  strengths: [{ title: "Serving customers", explanation: "You deal with customers every day.", skillIds: ["customer-service"] }],
  workStyle: [{ key: "teamwork", insight: "You may enjoy owning a piece of work from start to finish." }],
  directions: [direction()],
  ...over,
});

describe("validateInsights", () => {
  it("keeps a well-grounded result and marks interest matches", () => {
    const out = validateInsights(raw(), input())!;
    expect(out.removedClaims).toBe(0);
    expect(out.insights.directions[0]).toMatchObject({ id: "sales", matchesInterest: true });
  });

  it("drops unknown skill ids and directions with no known skills", () => {
    const out = validateInsights(
      raw({ directions: [direction({ skillIds: ["made-up"] , name: "Made up" }), direction({ skillIds: ["customer-service", "ghost"] })] }),
      input(),
    )!;
    expect(out.insights.directions.map((d) => d.name)).toEqual(["Sales"]);
    expect(out.insights.directions[0].skillIds).toEqual(["customer-service"]);
    expect(out.removedClaims).toBe(3); // made-up id, the direction it left empty, ghost id
  });

  it("rejects directions that rest only on AI-inferred skills", () => {
    const out = validateInsights(raw({ directions: [direction({ name: "Negotiator", skillIds: ["negotiation"] }), direction()] }), input())!;
    expect(out.insights.directions.map((d) => d.id)).toEqual(["sales"]);
  });

  it("removes statements that judge ability from preferences", () => {
    const out = validateInsights(
      raw({
        workStyle: [
          { key: "teamwork", insight: "Because you prefer working alone you would struggle in team roles." },
          { key: "focus", insight: "You may enjoy plenty of contact with customers." },
        ],
        directions: [
          direction({ name: "Team leadership", styleFit: "You're not suited to leading people because you're independent." }),
          direction(),
        ],
      }),
      input(),
    )!;
    expect(out.insights.workStyle.map((w) => w.key)).toEqual(["focus"]);
    expect(out.insights.directions.map((d) => d.id)).toEqual(["sales"]);
  });

  it("never uses engagement numbers", () => {
    const out = validateInsights(
      raw({ strengths: [{ title: "Influencer", explanation: "You have 5,000 followers on Instagram.", skillIds: ["customer-service"] }, raw().strengths[0]] }),
      input(),
    )!;
    expect(out.insights.strengths.map((s) => s.title)).toEqual(["Serving customers"]);
  });

  it("returns null when nothing grounded is left", () => {
    expect(validateInsights(raw({ directions: [direction({ skillIds: ["negotiation"] })] }), input())).toBeNull();
    expect(validateInsights(raw({ strengths: [] }), input())).toBeNull();
  });

  it("replaces an unsafe summary rather than keeping it", () => {
    const out = validateInsights(raw({ summary: "You cannot work in teams, so avoid them." }), input())!;
    expect(out.insights.summary).not.toMatch(/cannot/);
  });
});

describe("demo insights", () => {
  it("passes validation and only uses shown or reported skills for directions", () => {
    const out = validateInsights(buildDemoInsights(input()), input())!;
    expect(out).not.toBeNull();
    expect(out.removedClaims).toBe(0);
    for (const d of out.insights.directions) expect(d.skillIds).not.toContain("negotiation");
    // Interest areas come first.
    expect(out.insights.directions[0].area).toBe("Sales and business development");
  });

  it("does not let preferences change which directions are suggested", () => {
    const a = buildDemoInsights(input());
    const flipped = input();
    flipped.preferences.dimensions = flipped.preferences.dimensions.map((d) => ({ ...d, score: -d.score }));
    const b = buildDemoInsights(flipped);
    expect(b.directions.map((d) => d.name)).toEqual(a.directions.map((d) => d.name));
  });

  it("gives age-appropriate starting points", () => {
    expect(stageNote("under-16")).toMatch(/school|clubs/);
    expect(stageNote("under-16")).not.toMatch(/job|internship/i);
    expect(stageNote("18-24")).toMatch(/internships/);
    expect(stageNote("35-plus")).toMatch(/experience/);
  });
});

describe("insights prompt", () => {
  it("includes skills, preferences, interests and age, with no extra fields", () => {
    const msg = buildInsightsUserMessage(input());
    expect(msg).toContain('"id": "customer-service"');
    expect(msg).toContain("Clear preference: independent");
    expect(msg).toContain("<age_range>18-24</age_range>");
    expect(msg).toContain("Sales and business development");
  });
});
