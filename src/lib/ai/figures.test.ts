import { describe, expect, it } from "vitest";
import { dropUnsupportedFigures, figureGuard, figuresIn, knownFigures, SCIENTIFIC_CLAIM } from "./figures";

const about = (text: string, known: Set<string>) => dropUnsupportedFigures(text, known, "about").text;
const plan = (text: string, known: Set<string>) => dropUnsupportedFigures(text, known, "plan").text;

describe("made-up figures", () => {
  const known = knownFigures("I sold 1,200 phone cases in 2024.", "Selling phones — 2 years", "I designed flyers for three small businesses.");

  it("normalises figures, spelled-out numbers, scales and percentages", () => {
    expect(figuresIn("1,200 cases, 2.0 hours and 40%")).toEqual(["1200", "2", "40%"]);
    expect(figuresIn("five years, twenty-one shops, two hundred customers")).toEqual(["5", "21", "200"]);
    expect(figuresIn("2 million naira, 50k and 40 percent")).toEqual(["2000000", "50000", "40%"]);
    expect(figuresIn("hundreds of customers")).toEqual(["hundreds"]);
    expect([...known]).toEqual(expect.arrayContaining(["1200", "2024", "2", "3"]));
  });

  it("keeps sentences whose figures the person gave, and drops invented ones", () => {
    const out = dropUnsupportedFigures("You sold 1200 phone cases. You raised sales by 40% in 3 months. You handle customers well.", known);
    expect(out).toEqual({ text: "You sold 1200 phone cases. You handle customers well.", removed: 1 });
  });

  it("preserves figures the person gave, however they are written", () => {
    expect(about("You've sold phones for two years.", known)).toBe("You've sold phones for two years.");
    expect(about("You designed for 3 small businesses.", known)).toBe("You designed for 3 small businesses.");
    expect(about("In 2024 you sold 1,200 cases.", known)).toBe("In 2024 you sold 1,200 cases.");
  });

  it("drops invented years of experience, percentages, customer counts, revenue and achievements", () => {
    for (const invented of [
      "You have 5 years of experience in sales.",
      "You've been selling for five years.",
      "You increased sales by 35%.",
      "You've served 450 customers.",
      "You served hundreds of customers.",
      "You made 2 million naira in sales.",
      "You won 1st place in a design contest.",
      "With 3 years in retail, you are ready to lead.",
    ]) {
      expect(about(invented, knownFigures("I sell phones on WhatsApp."))).toBe("");
      expect(plan(invented, knownFigures("I sell phones on WhatsApp."))).toBe("");
    }
  });

  it("does not let a known number stand in for a different figure", () => {
    expect(about("You made 2 million naira.", known)).toBe("");
    expect(about("You grew sales by 2%.", known)).toBe("");
  });

  it("allows counts of SkillBridge's own results, but not of the person's work", () => {
    expect(figuresIn("We found 4 skills, including 2 hidden skills, and 3 career paths.")).toEqual([]);
    expect(figuresIn("You have 2 skills in this area. Your top 3 paths are below.")).toEqual([]);
    expect(figuresIn("You finished 5 projects for 30 customers.")).toEqual(["5", "30"]);
    expect(about("You're a top 5% seller.", new Set())).toBe("");
  });

  it("keeps plan durations, dates and plan counts in text about the person, unless they are a claim", () => {
    const none = new Set<string>();
    expect(about("Spend 2 hours a week on this. Start in week 3.", none)).toBe("Spend 2 hours a week on this. Start in week 3.");
    expect(about("This 90-day plan has 3 phases and 12 tasks.", none)).toBe("This 90-day plan has 3 phases and 12 tasks.");
    expect(about("Demand for this work is growing in 2026.", none)).toBe("Demand for this work is growing in 2026.");
    expect(about("You've practised this for 3 months.", none)).toBe("");
    expect(about("Ask 5 customers for feedback.", none)).toBe(""); // not a plan unit, so not allowed in text about the person
  });

  it("keeps targets and requirements in plan text, and drops only the claims in it", () => {
    const none = new Set<string>();
    for (const target of [
      "Make 3 flyers for a local shop.",
      "Practise for 2 hours a week.",
      "By day 30 you'll have practised the basics.",
      "Write seven content ideas, one for each day.",
      "Score 80% on the free quiz.",
      "Create a 7-day marketing campaign.",
      "Project 1: plan and start",
    ]) {
      expect(plan(target, none)).toBe(target);
    }
    expect(plan("Ask 5 customers for feedback. You've already served 200 customers.", none)).toBe("Ask 5 customers for feedback.");
    expect(plan("Build on the 2 designs you already have.", none)).toBe("");
    expect(plan("Build on the 3 designs you already have.", known)).toBe("Build on the 3 designs you already have.");
  });

  it("leaves text without figures alone", () => {
    expect(dropUnsupportedFigures("You keep clear records of daily sales.", new Set())).toEqual({ text: "You keep clear records of daily sales.", removed: 0 });
  });

  it("counts removals, and leaves text another rule rejects for that rule", () => {
    const guard = figureGuard(new Set(), (t) => /followers/.test(t));
    expect(guard.about("You've served 450 customers. You listen well.")).toBe("You listen well.");
    expect(guard.plan("Make 3 flyers. You've already won 4 awards.")).toBe("Make 3 flyers.");
    expect(guard.about("You have 10,000 followers.")).toBe("You have 10,000 followers.");
    expect(guard.ok("Managed 40 staff")).toBe(false); // a skill name with an invented figure
    expect(guard.ok("Customer service")).toBe(true);
    expect(guard.ok("Level 2 food hygiene", "plan")).toBe(true); // a course or path name in plan text
    expect(guard.planList(["Make 3 flyers.", "You've already won 4 awards."])).toEqual(["Make 3 flyers."]);
    expect(guard.removed).toBe(3);
  });

  it("flags claims that preferences are a scientific personality result", () => {
    expect(SCIENTIFIC_CLAIM.test("This is a scientifically validated result.")).toBe(true);
    expect(SCIENTIFIC_CLAIM.test("Your psychometric profile shows…")).toBe(true);
    expect(SCIENTIFIC_CLAIM.test("You enjoy working with people.")).toBe(false);
  });
});
