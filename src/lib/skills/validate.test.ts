import { describe, expect, it } from "vitest";
import { experienceSchema } from "@/lib/experience/schema";
import { buildDemoAnalysis } from "./demo";
import type { ModelSkillAnalysis } from "./schema";
import { quoteAppearsIn, sourceEntries, validateSkillAnalysis } from "./validate";

const experience = experienceSchema.parse({
  informalWork: [
    {
      id: "shop",
      title: "Ran my mum's provisions shop",
      organisation: "Family business",
      description: "Served customers every Saturday, tracked daily sales in a notebook, and reordered stock from the market each week.",
    },
  ],
  community: [
    {
      id: "fellowship",
      title: "Youth fellowship secretary",
      description: "Organised the yearly fundraiser and wrote the minutes for our monthly meetings.",
    },
  ],
  careerInterests: { areas: ["Data and analysis"], notes: "I want to work with data" },
});

const skill = (overrides: Partial<ModelSkillAnalysis["skills"][number]> = {}): ModelSkillAnalysis["skills"][number] => ({
  name: "Record keeping",
  category: "Analytical and problem-solving",
  explanation: "You kept accurate written records of sales and meetings.",
  confidence: "high",
  evidence: [
    { entryId: "shop", quote: "tracked daily sales in a notebook" },
    { entryId: "fellowship", quote: "wrote the minutes for our monthly meetings" },
  ],
  ...overrides,
});

describe("quote matching", () => {
  it("ignores case, punctuation and curly quotes", () => {
    expect(quoteAppearsIn("Tracked daily sales, in a notebook", "...tracked daily sales in a notebook.")).toBe(true);
    expect(quoteAppearsIn("my mum’s provisions shop", "Ran my mum's provisions shop")).toBe(true);
  });
  it("accepts ellipses between real fragments only", () => {
    const text = "Served customers every Saturday, tracked daily sales in a notebook";
    expect(quoteAppearsIn("Served customers … in a notebook", text)).toBe(true);
    expect(quoteAppearsIn("Served customers … managed a team", text)).toBe(false);
  });
  it("rejects invented text", () => {
    expect(quoteAppearsIn("managed a team of five staff", "Served customers every Saturday")).toBe(false);
  });
});

describe("validateSkillAnalysis", () => {
  it("keeps well-evidenced skills and attaches entry titles", () => {
    const result = validateSkillAnalysis({ summary: "Strong record keeper.", skills: [skill()] }, experience)!;
    expect(result.removedClaims).toBe(0);
    expect(result.analysis.skills[0].evidence[0]).toMatchObject({ entryTitle: "Ran my mum's provisions shop", section: "Informal work" });
    expect(result.analysis.skills[0].confidence).toBe("high");
  });

  it("drops fabricated quotes, unknown entries and career-interest citations", () => {
    const result = validateSkillAnalysis(
      {
        summary: "x",
        skills: [
          skill(),
          skill({ name: "Team management", evidence: [{ entryId: "shop", quote: "managed a team of five staff" }] }),
          skill({ name: "Data analysis", evidence: [{ entryId: "career-interests", quote: "I want to work with data" }] }),
          skill({ name: "Accounting", evidence: [{ entryId: "nope", quote: "tracked daily sales" }] }),
        ],
      },
      experience,
    )!;
    expect(result.analysis.skills.map((s) => s.name)).toEqual(["Record keeping"]);
    expect(result.removedClaims).toBe(6); // 3 bad quotes + 3 skills left without evidence
  });

  it("downgrades high confidence backed by a single quote, and removes duplicates", () => {
    const result = validateSkillAnalysis(
      {
        summary: "x",
        skills: [
          skill({ evidence: [{ entryId: "shop", quote: "tracked daily sales in a notebook" }] }),
          skill({ name: "record keeping" }),
        ],
      },
      experience,
    )!;
    expect(result.analysis.skills).toHaveLength(1);
    expect(result.analysis.skills[0].confidence).toBe("medium");
    expect(result.removedClaims).toBe(1);
  });

  it("returns null when nothing trustworthy is left", () => {
    expect(
      validateSkillAnalysis({ summary: "x", skills: [skill({ evidence: [{ entryId: "shop", quote: "won an award" }] })] }, experience),
    ).toBeNull();
  });

  it("does not offer career interests as citable entries", () => {
    expect(sourceEntries(experience).map((e) => e.id)).toEqual(["shop", "fellowship"]);
  });
});

describe("demo analysis", () => {
  it("only produces skills that pass validation", () => {
    const raw = buildDemoAnalysis(experience);
    const result = validateSkillAnalysis(raw, experience)!;
    expect(result.removedClaims).toBe(0);
    const names = result.analysis.skills.map((s) => s.name);
    expect(names).toEqual(expect.arrayContaining(["Customer service", "Inventory management", "Record keeping", "Event planning"]));
  });
});
