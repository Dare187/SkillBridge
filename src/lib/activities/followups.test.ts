import { describe, expect, it } from "vitest";
import { getActivity, followUpShown, HOW_LEARNED } from "./catalog";
import { activitySources } from "./schema";

describe("evidence follow-ups", () => {
  it("asks how often and for a result only after they say they've done it", () => {
    const often = getActivity("events")!.followUps.find((q) => q.id === "events.often")!;
    expect(followUpShown(often, {})).toBe(false);
    expect(followUpShown(often, { "events.how": [HOW_LEARNED] })).toBe(false);
    expect(followUpShown(often, { "events.how": ["on-my-own"] })).toBe(true);
  });

  it("leaves out answers to questions that are no longer asked", () => {
    const texts = activitySources({ selected: ["events"], answers: { "events.how": [HOW_LEARNED], "events.often": ["many-times-in-different-situations"] }, notes: {} }).map((s) => s.text);
    expect(texts).toContain("How did you do it? I've learned about it, not done it yet.");
    expect(texts.some((t) => t.startsWith("How many times"))).toBe(false);
  });
});
