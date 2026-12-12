import { describe, expect, it } from "vitest";
import { experienceSchema } from "@/lib/experience/schema";
import { buildDemoAnalysis } from "./demo";
import { profileSkills, type ModelSkillAnalysis } from "./schema";
import { collectSources } from "./sources";
import { quoteAppearsIn, validateSkillAnalysis } from "./validate";

const experience = experienceSchema.parse({
  informalWork: [
    {
      id: "e1",
      title: "Selling provisions",
      description: "I ran my mum's provisions stall after school, served customers and kept a notebook of daily sales.",
    },
  ],
  careerInterests: { areas: ["Entrepreneurship"] },
});

const sources = collectSources({
  experience,
  ageBand: "18-24",
  activities: { selected: ["selling", "design"], answers: { "selling.channels": ["whatsapp", "instagram"], "design.tools": ["canva"] }, notes: {} },
  links: [{ id: "l1", type: "github", url: "https://github.com/ada" }],
  documents: [{ id: "d1", kind: "cv", name: "cv.pdf", text: "Volunteer secretary, Youth Fellowship. Wrote minutes for weekly meetings." }],
  images: [{ id: "i1", name: "flyer.png" }],
  accounts: [
    {
      platform: "github",
      data: {
        profile: { displayName: "Ada", url: "https://github.com/ada", bio: "I love building things" },
        items: [
          {
            id: "repo:ada/shop",
            kind: "repository",
            title: "shop",
            url: "https://github.com/ada/shop",
            text: 'Repository "shop".\nDescription: Online store for my hair business\nLanguages: TypeScript, CSS.\nCommits by this person: 42.',
          },
        ],
        notes: [],
      },
    },
  ],
});

type RawSkill = ModelSkillAnalysis["skills"][number];
const skill = (over: Partial<RawSkill>): RawSkill => ({
  name: "Customer service",
  category: "Communication and interpersonal",
  type: "demonstrated",
  explanation: "You served customers at the stall every day.",
  confidence: "medium",
  level: "intermediate",
  application: "independent",
  evidence: [{ sourceId: "entry:e1", quote: "served customers" }],
  nextStep: "Ask a regular customer for a short written reference.",
  hidden: false,
  transferable: true,
  transferableTo: "retail, hospitality and customer support",
  ...over,
});
const raw = (skills: RawSkill[], moreInfoRequests: string[] = []): ModelSkillAnalysis => ({ summary: "You have strong selling experience.", skills, moreInfoRequests, skillsToDevelop: [], careerApplications: [] });

describe("evidence sources", () => {
  it("collects every kind of source and never career interests", () => {
    const kinds = sources.map((s) => s.kind);
    expect(new Set(kinds)).toEqual(new Set(["activity", "answer", "entry", "document", "image", "link", "account"]));
    expect(sources.find((s) => s.id === "account:github:repo:ada/shop")).toMatchObject({ concrete: true, label: "GitHub repository: shop (connected)" });
    expect(sources.find((s) => s.id === "account:github:profile")).toMatchObject({ concrete: false });
    expect(sources.some((s) => s.text.includes("Entrepreneurship"))).toBe(false);
    expect(sources.find((s) => s.id === "answer:selling.channels")?.text).toBe("How do you usually sell? WhatsApp, Instagram.");
  });
});

describe("quote matching", () => {
  it("matches ignoring case, punctuation and an ellipsis", () => {
    expect(quoteAppearsIn("Served customers … daily sales", "I served customers and kept a notebook of daily sales.")).toBe(true);
    expect(quoteAppearsIn("managed a team of ten", "I served customers")).toBe(false);
  });
});

describe("validateSkillAnalysis", () => {
  it("keeps supported skills and labels the source", () => {
    const r = validateSkillAnalysis(raw([skill({})]), sources)!;
    expect(r.analysis.skills[0]).toMatchObject({ id: "customer-service", type: "demonstrated", evidence: [{ kind: "entry", label: "Informal work: Selling provisions" }] });
    expect(r.removedClaims).toBe(0);
  });

  it("removes invented claims", () => {
    const r = validateSkillAnalysis(
      raw([skill({}), skill({ name: "Team leadership", evidence: [{ sourceId: "entry:e1", quote: "managed a team of ten staff" }] })]),
      sources,
    )!;
    expect(r.analysis.skills.map((s) => s.name)).toEqual(["Customer service"]);
    expect(r.removedClaims).toBe(2);
  });

  it("rejects evidence citing an unknown source", () => {
    expect(validateSkillAnalysis(raw([skill({ evidence: [{ sourceId: "entry:nope", quote: "served customers" }] })]), sources)).toBeNull();
  });

  it("treats a ticked card as self-reported, never demonstrated or high confidence", () => {
    const r = validateSkillAnalysis(
      raw([
        skill({
          name: "Sales",
          type: "demonstrated",
          confidence: "high",
          evidence: [
            { sourceId: "activity:selling", quote: "I sell products or services" },
            { sourceId: "answer:selling.channels", quote: "WhatsApp, Instagram" },
          ],
        }),
      ]),
      sources,
    )!;
    expect(r.analysis.skills[0]).toMatchObject({ type: "self-reported", confidence: "medium" });
  });

  it("keeps potential skills at low confidence", () => {
    const r = validateSkillAnalysis(
      raw([skill({ name: "Graphic design", type: "inferred", confidence: "medium", evidence: [{ sourceId: "answer:design.tools", quote: "Canva" }] })]),
      sources,
    )!;
    expect(r.analysis.skills[0]).toMatchObject({ type: "inferred", confidence: "low" });
  });

  it("caps skill levels to what the evidence shows", () => {
    const one = validateSkillAnalysis(raw([skill({ level: "advanced" })]), sources)!;
    expect(one.analysis.skills[0].level).toBe("intermediate");
    const inferred = validateSkillAnalysis(raw([skill({ type: "inferred", level: "intermediate" })]), sources)!;
    expect(inferred.analysis.skills[0].level).toBe("beginner");
  });

  it("needs two different sources for high confidence", () => {
    const one = validateSkillAnalysis(raw([skill({ confidence: "high" })]), sources)!;
    expect(one.analysis.skills[0].confidence).toBe("medium");
    const two = validateSkillAnalysis(
      raw([
        skill({
          name: "Record keeping",
          confidence: "high",
          evidence: [
            { sourceId: "entry:e1", quote: "kept a notebook of daily sales" },
            { sourceId: "doc:d1", quote: "Wrote minutes for weekly meetings" },
          ],
        }),
      ]),
      sources,
    )!;
    expect(two.analysis.skills[0].confidence).toBe("high");
  });

  it("accepts a description as image evidence", () => {
    const r = validateSkillAnalysis(
      raw([skill({ name: "Flyer design", category: "Creative", evidence: [{ sourceId: "image:i1", quote: "A printed event flyer with a clear headline and date" }] })]),
      sources,
    )!;
    expect(r.analysis.skills[0]).toMatchObject({ type: "demonstrated", evidence: [{ kind: "image" }] });
  });

  it("orders demonstrated before self-reported before potential, and merges duplicates", () => {
    const r = validateSkillAnalysis(
      raw([
        skill({ name: "Graphic design", type: "inferred", evidence: [{ sourceId: "answer:design.tools", quote: "Canva" }] }),
        skill({ name: "Sales", type: "self-reported", evidence: [{ sourceId: "activity:selling", quote: "I sell products" }] }),
        skill({}),
        skill({ name: "customer service" }),
      ]),
      sources,
    )!;
    expect(r.analysis.skills.map((s) => s.type)).toEqual(["demonstrated", "self-reported", "inferred"]);
  });

  it("keeps up to three follow-up questions", () => {
    const r = validateSkillAnalysis(raw([skill({})], ["What did you design?", "x", "Who were your customers?", "Q3 long enough?", "Q4 dropped?"]), sources)!;
    expect(r.analysis.moreInfoRequests).toEqual(["What did you design?", "Who were your customers?", "Q3 long enough?"]);
  });
});

describe("connected-account evidence", () => {
  it("counts a repository as demonstrated and lets one source support several skills", () => {
    const r = validateSkillAnalysis(
      raw([
        skill({ name: "TypeScript", category: "Digital and technology", evidence: [{ sourceId: "account:github:repo:ada/shop", quote: "Languages: TypeScript, CSS" }] }),
        skill({ name: "E-commerce", category: "Commercial and entrepreneurial", evidence: [{ sourceId: "account:github:repo:ada/shop", quote: "Online store for my hair business" }] }),
      ]),
      sources,
    )!;
    expect(r.analysis.skills.map((s) => [s.name, s.type, s.evidence[0].kind])).toEqual([
      ["TypeScript", "demonstrated", "account"],
      ["E-commerce", "demonstrated", "account"],
    ]);
    expect(r.analysis.skills[0].nextStep).toBe("Ask a regular customer for a short written reference.");
  });

  it("treats a profile bio as self-reported", () => {
    const r = validateSkillAnalysis(raw([skill({ name: "Making", evidence: [{ sourceId: "account:github:profile", quote: "I love building things" }] })]), sources)!;
    expect(r.analysis.skills[0].type).toBe("self-reported");
  });

  it("drops a quote that isn't in the imported data", () => {
    expect(validateSkillAnalysis(raw([skill({ evidence: [{ sourceId: "account:github:repo:ada/shop", quote: "500 stars and 2,000 followers" }] })]), sources)).toBeNull();
  });
});

describe("demo analysis", () => {
  it("produces only validated skills from the person's words", () => {
    const r = validateSkillAnalysis(buildDemoAnalysis(sources), sources)!;
    expect(r.removedClaims).toBe(0);
    expect(r.analysis.skills.length).toBeGreaterThan(0);
    expect(r.analysis.skills.find((s) => s.name === "Customer service")?.type).toBe("demonstrated");
  });
});

describe("profileSkills", () => {
  it("includes skills the person added themselves, as confirmed and self-reported", () => {
    const out = profileSkills(null, {
      "manual:baking": { status: "confirmed", name: "Baking", explanation: "I bake cakes for birthdays.", manual: { category: "Creative", createdAt: "2026-12-12" } },
    });
    expect(out).toEqual([expect.objectContaining({ name: "Baking", type: "self-reported", confirmed: true, addedByYou: true, evidence: [] })]);
  });

  it("applies the person's decisions", () => {
    const { analysis } = validateSkillAnalysis(
      raw([skill({}), skill({ name: "Sales", type: "self-reported", evidence: [{ sourceId: "activity:selling", quote: "I sell products" }] })]),
      sources,
    )!;
    const out = profileSkills(analysis, { sales: { status: "removed" }, "customer-service": { status: "confirmed", name: "Customer care" } });
    expect(out).toHaveLength(1);
    expect(out[0]).toMatchObject({ name: "Customer care", confirmed: true, editedByYou: true });
  });
});

describe("application level and confidence score", () => {
  const src = (id: string, text: string, concrete = false) => ({ id, kind: (id.split(":")[0] as "entry"), label: id, text, concrete });
  const cardSources = (how: string) => [src("activity:events", "I organise events."), src("answer:events.how", `How did you do it? ${how}.`)];
  const raw = (over: Partial<RawSkill>) => ({ summary: "A summary.", skills: [skill(over)], moreInfoRequests: [], skillsToDevelop: [], careerApplications: [] });

  it("keeps a skill the person has only learned about at theory", () => {
    const out = validateSkillAnalysis(
      raw({ name: "Event planning", type: "self-reported", application: "independent", evidence: [{ sourceId: "activity:events", quote: "I organise events" }] }),
      cardSources("I've learned about it, not done it yet"),
    )!;
    expect(out.analysis.skills[0].application).toBe("theoretical");
    expect(out.analysis.skills[0].confidence).toBe("low");
  });

  it("caps help-only use at assisted and never lets a ticked card score high", () => {
    const out = validateSkillAnalysis(
      raw({ name: "Event planning", type: "self-reported", application: "repeated", confidence: "high", evidence: [{ sourceId: "activity:events", quote: "I organise events" }] }),
      cardSources("With help or guidance"),
    )!;
    expect(out.analysis.skills[0].application).toBe("assisted");
    expect(out.analysis.skills[0].confidenceScore!).toBeLessThan(40);
  });

  it("needs two separate sources of shown work for repeated use, and scores it higher", () => {
    const sources = [src("entry:e1", "Ran the stall and served customers every day for two years", true), src("entry:e2", "Served customers at the church shop on Sundays", true)];
    const two = validateSkillAnalysis(raw({ application: "repeated", evidence: [{ sourceId: "entry:e1", quote: "served customers every day" }, { sourceId: "entry:e2", quote: "Served customers at the church shop" }] }), sources)!;
    const one = validateSkillAnalysis(raw({ application: "repeated", evidence: [{ sourceId: "entry:e1", quote: "served customers every day" }] }), sources)!;
    expect(two.analysis.skills[0].application).toBe("repeated");
    expect(one.analysis.skills[0].application).toBe("independent");
    expect(two.analysis.skills[0].confidenceScore!).toBeGreaterThan(one.analysis.skills[0].confidenceScore!);
    expect(two.analysis.skills[0].confidence).toBe("high");
  });
});
