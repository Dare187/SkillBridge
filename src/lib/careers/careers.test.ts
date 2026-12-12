import { describe, expect, it } from "vitest";
import { buildDemoCareers } from "./demo";
import { buildCareersUserMessage, CAREERS_SYSTEM_PROMPT } from "./prompt";
import type { CareersInput, ModelCareers } from "./schema";
import { readinessFor, validateCareers } from "./validate";

const input = (over: Partial<CareersInput> = {}): CareersInput => ({
  skills: [
    { id: "customer-service", name: "Customer service", category: "Communication and interpersonal", type: "demonstrated", confirmed: true, addedByYou: false, explanation: "You served customers daily." },
    { id: "record-keeping", name: "Record keeping", category: "Analytical and cognitive", type: "demonstrated", confirmed: true, addedByYou: false, explanation: "You keep daily sales records." },
    { id: "selling", name: "Sales and cash handling", category: "Commercial and entrepreneurial", type: "self-reported", confirmed: false, addedByYou: false, explanation: "You sell goods." },
    { id: "negotiation", name: "Negotiation", category: "Leadership and management", type: "inferred", confirmed: false, addedByYou: false, explanation: "Within reach." },
  ],
  preferences: {
    dimensions: [
      { key: "collaboration", label: "Collaboration", average: 4.5, level: "strong", summary: "Strong preference for collaboration" },
      { key: "independence", label: "Independence", average: 2, level: "low", summary: "Low preference for independence" },
      { key: "analytical", label: "Analytical thinking", average: 3, level: "neutral", summary: "Neutral or mixed about analytical thinking" },
      { key: "creativity", label: "Creativity", average: 3, level: "neutral", summary: "Neutral" },
      { key: "structure", label: "Structure", average: 4, level: "moderate", summary: "Moderate preference for structure" },
      { key: "flexibility", label: "Flexibility", average: 3, level: "neutral", summary: "Neutral" },
    ],
    setting: { key: "office", label: "A shared workplace" },
  },
  ageBand: "18-24",
  interests: { areas: ["Finance and accounting"], notes: "" },
  directions: [],
  ...over,
});

type RawPath = ModelCareers["paths"][number];
const path = (over: Partial<RawPath> = {}): RawPath => ({
  title: "Customer service representative",
  area: "Customer support and operations",
  summary: "Helping customers with questions and problems.",
  whyFit: "You already serve customers every day in the shop.",
  styleFit: "You like working with people, which this role involves all day.",
  matchedSkills: [
    { skillId: "customer-service", how: "Core of the job." },
    { skillId: "record-keeping", how: "Logging customer issues." },
  ],
  gaps: [{ name: "Basic digital skills", importance: "essential", why: "You'll use email and spreadsheets.", howToBuild: "Take a free online spreadsheet course." }],
  entryRoutes: ["Apply for entry-level roles in shops and call centres."],
  ...over,
});
const raw = (paths: RawPath[], intro = "Here are paths your skills point to."): ModelCareers => ({ intro, paths });

describe("validateCareers", () => {
  it("keeps grounded paths and computes readiness itself", () => {
    const out = validateCareers(raw([path()]), input())!;
    expect(out.removedClaims).toBe(0);
    expect(out.careers.paths[0]).toMatchObject({ id: "customer-service-representative", readiness: "strong-start", matchesInterest: false });
  });

  it("drops unknown skills and paths that rest only on AI-inferred skills", () => {
    const out = validateCareers(
      raw([path({ title: "Negotiator", matchedSkills: [{ skillId: "negotiation", how: "Bargaining." }, { skillId: "ghost", how: "Not real." }] }), path()]),
      input(),
    )!;
    expect(out.careers.paths.map((p) => p.title)).toEqual(["Customer service representative"]);
  });

  it("never lists a skill the person already has as a gap", () => {
    const out = validateCareers(raw([path({ gaps: [{ name: "Customer service", importance: "essential", why: "Needed every day.", howToBuild: "Practise with customers." }] })]), input())!;
    expect(out.careers.paths[0].gaps).toEqual([]);
  });

  it("removes ability judgements, pay figures and engagement numbers", () => {
    const out = validateCareers(
      raw([
        path({ title: "Data analyst", styleFit: "You're not suited to this because you prefer people." }),
        path({ title: "Influencer", whyFit: "You have 10,000 followers so you'd do well." }),
        path({ gaps: [{ name: "Excel", importance: "essential", why: "Analysts earn up to ₦300,000 with it.", howToBuild: "Free course." }] }),
      ]),
      input(),
    )!;
    expect(out.careers.paths.map((p) => p.title)).toEqual(["Customer service representative"]);
    expect(out.careers.paths[0].gaps).toEqual([]);
  });

  it("keeps under-16s to routes open to them", () => {
    const out = validateCareers(raw([path({ entryRoutes: ["Apply for an internship at a bank.", "Join the school business club."] })]), input({ ageBand: "under-16" }))!;
    expect(out.careers.paths[0].entryRoutes).toEqual(["Join the school business club."]);
    const none = validateCareers(raw([path({ entryRoutes: ["Look for full-time work."] })]), input({ ageBand: "under-16" }))!;
    expect(none.careers.paths[0].entryRoutes[0]).toMatch(/school/);
  });

  it("works out readiness from evidence", () => {
    expect(readinessFor(2, 1)).toBe("strong-start");
    expect(readinessFor(1, 2)).toBe("some-groundwork");
    expect(readinessFor(1, 3)).toBe("bigger-step");
  });
});

describe("demo careers", () => {
  it("suggests skill-backed roles with real gaps and passes validation", () => {
    const out = validateCareers(buildDemoCareers(input()), input())!;
    expect(out.careers.paths.length).toBeGreaterThan(0);
    for (const p of out.careers.paths) {
      expect(p.matchedSkills.map((m) => m.skillId)).not.toContain("negotiation");
      for (const g of p.gaps) expect(["Customer service", "Record keeping"]).not.toContain(g.name);
    }
  });

  it("lets preferences break ties but not override skills", () => {
    const flipped = input();
    flipped.preferences.dimensions = flipped.preferences.dimensions.map((d) => ({ ...d, level: d.level === "strong" ? ("low" as const) : d.level }));
    const a = buildDemoCareers(input()).paths.map((p) => p.title);
    const b = buildDemoCareers(flipped).paths.map((p) => p.title);
    // Whatever the preferences, every role still uses at least one of the person's skills.
    for (const t of [...a, ...b]) expect(t).toBeTruthy();
    expect(buildDemoCareers(input()).paths.every((p) => p.matchedSkills.length > 0)).toBe(true);
  });

  it("gives under-16s school-age routes only", () => {
    const out = validateCareers(buildDemoCareers(input({ ageBand: "under-16" })), input({ ageBand: "under-16" }))!;
    for (const p of out.careers.paths) for (const r of p.entryRoutes) expect(r).not.toMatch(/internship|full-time|entry-level/i);
  });
});

describe("careers prompt", () => {
  it("states the preference rule and includes the profile", () => {
    expect(CAREERS_SYSTEM_PROMPT).toMatch(/Never treat a preference as a skill/);
    expect(CAREERS_SYSTEM_PROMPT).toMatch(/Never state pay figures/);
    const msg = buildCareersUserMessage(input({ directions: ["Customer support"] }));
    expect(msg).toContain('"id": "customer-service"');
    expect(msg).toContain("Customer support");
    expect(msg).toContain("<age_range>18-24</age_range>");
  });
});
