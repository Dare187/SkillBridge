import { describe, expect, it } from "vitest";
import { dropUnsupportedFigures, figuresIn, knownFigures } from "./figures";

describe("made-up figures", () => {
  const known = knownFigures("I sold 1,200 phone cases in 2024.", "Age 18-24");

  it("normalises figures", () => {
    expect(figuresIn("1,200 cases, 2.0 hours and 40%")).toEqual(["1200", "2", "40"]);
    expect([...known]).toEqual(expect.arrayContaining(["1200", "2024", "18", "24"]));
  });

  it("keeps sentences whose figures the person gave, and drops invented ones", () => {
    const out = dropUnsupportedFigures("You sold 1200 phone cases. You raised sales by 40% in 3 months. You handle customers well.", known);
    expect(out).toEqual({ text: "You sold 1200 phone cases. You handle customers well.", removed: 1 });
  });

  it("allows counts of SkillBridge's own results, but not of the person's work", () => {
    expect(figuresIn("We found 4 skills, including 2 hidden skills, and 3 career paths.")).toEqual([]);
    expect(figuresIn("You finished 5 projects for 30 customers.")).toEqual(["5", "30"]);
  });

  it("leaves text without figures alone", () => {
    expect(dropUnsupportedFigures("You keep clear records of daily sales.", new Set())).toEqual({ text: "You keep clear records of daily sales.", removed: 0 });
  });
});
