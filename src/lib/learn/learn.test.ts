import { describe, expect, it } from "vitest";
import { skillPaths } from "./catalogue";
import { currentStep, planDays } from "./plan";
import { minutesOptions } from "./schema";

describe("planDays", () => {
  it("shares days between short steps and spreads long ones", () => {
    const { days, total } = planDays([{ minutes: 20 }, { minutes: 40 }, { minutes: 30 }, { minutes: 150 }], 60);
    expect(days).toEqual([{ from: 1, to: 1 }, { from: 1, to: 1 }, { from: 2, to: 2 }, { from: 3, to: 5 }]);
    expect(total).toBe(5);
  });
  it("doesn't add an empty day after an exact fit", () => {
    expect(planDays([{ minutes: 120 }, { minutes: 60 }], 60)).toEqual({ days: [{ from: 1, to: 2 }, { from: 3, to: 3 }], total: 3 });
    expect(planDays([], 60).total).toBe(0);
  });
});

describe("skill paths", () => {
  it("take different numbers of days, and fewer with more time each day", () => {
    const at = (m: number) => skillPaths.map((p) => planDays(p.steps, m).total);
    expect(new Set(at(60)).size).toBe(skillPaths.length);
    for (const p of skillPaths) {
      const [a, b, c] = minutesOptions.map((m) => planDays(p.steps, m).total);
      expect(a).toBeGreaterThan(b);
      expect(b).toBeGreaterThan(c);
    }
  });
  it("have unique ids, https links from known providers and answerable questions", () => {
    const hosts = ["www.canva.com", "support.google.com", "developer.mozilla.org", "www.youtube.com", "sheets.google.com"];
    expect(new Set(skillPaths.map((p) => p.id)).size).toBe(skillPaths.length);
    for (const p of skillPaths) {
      expect(new Set(p.steps.map((s) => s.id)).size).toBe(p.steps.length);
      for (const url of [p.app.url, ...p.steps.map((s) => s.resource.url)]) {
        expect(new URL(url).protocol).toBe("https:");
        expect(hosts).toContain(new URL(url).hostname);
      }
      for (const s of p.steps) expect(s.check.options[s.check.answer]).toBeTruthy();
    }
  });
  it("finds the first step without proof", () => {
    expect(currentStep([{ id: "a" }, { id: "b" }], { a: 1 })?.id).toBe("b");
    expect(currentStep([{ id: "a" }], { a: 1 })).toBeNull();
  });
});
