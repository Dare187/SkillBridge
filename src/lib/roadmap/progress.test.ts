import { describe, expect, it } from "vitest";
import { currentPhase, hoursLeft, nextTask, overallProgress, phaseProgress } from "./progress";
import type { Roadmap } from "./schema";

const task = (id: string, hours = 2) => ({ id, title: `Task ${id}`, detail: "Do the thing properly.", kind: "learn" as const, hours, skill: "Pitching", skillKind: "gap" as const, output: "Notes" });
const roadmap: Roadmap = {
  intro: "A plan for ninety days.",
  phases: [
    { phase: "learn", goal: "Learn the basics well.", milestone: "Basics learned by day 30.", successIndicators: [], weeks: [{ week: 1, focus: "Start", tasks: [task("a"), task("b")] }, { week: 2, focus: "More", tasks: [task("c", 1.5)] }] },
    { phase: "build", goal: "Build two projects.", milestone: "Two projects by day 60.", successIndicators: [], weeks: [{ week: 5, focus: "P1", tasks: [task("d")] }, { week: 6, focus: "P2", tasks: [task("e")] }] },
    { phase: "ready", goal: "Get ready to apply.", milestone: "One application by day 90.", successIndicators: [], weeks: [{ week: 9, focus: "CV", tasks: [task("f")] }, { week: 10, focus: "Apply", tasks: [task("g")] }] },
  ],
};

describe("roadmap progress", () => {
  it("counts progress per phase and overall", () => {
    expect(phaseProgress(roadmap, ["a", "d"]).map((p) => [p.label, p.done, p.total])).toEqual([["Learn", 1, 3], ["Build", 1, 2], ["Get Ready", 0, 2]]);
    expect(overallProgress(roadmap, ["a", "d"])).toEqual({ done: 2, total: 7, percent: 29 });
    expect(overallProgress(roadmap, [])).toEqual({ done: 0, total: 7, percent: 0 });
  });

  it("recommends the first unticked task, in plan order, with its week", () => {
    expect(nextTask(roadmap, ["a"])).toMatchObject({ id: "b", week: 1, phase: "learn" });
    expect(nextTask(roadmap, ["a", "b", "c"])).toMatchObject({ id: "d", week: 5, phase: "build" });
    expect(nextTask(roadmap, ["a", "b", "c", "d", "e", "f", "g"])).toBeNull();
  });

  it("opens the phase holding the next task, or the last when all are done", () => {
    expect(currentPhase(roadmap, [])).toBe("learn");
    expect(currentPhase(roadmap, ["a", "b", "c", "d", "e"])).toBe("ready");
    expect(currentPhase(roadmap, ["a", "b", "c", "d", "e", "f", "g"])).toBe("ready");
  });

  it("adds up the hours still to do", () => {
    expect(hoursLeft(roadmap, [])).toBe(13.5);
    expect(hoursLeft(roadmap, ["c"])).toBe(12);
  });
});
