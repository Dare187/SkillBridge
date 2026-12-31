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

import { activities as allActivities } from "./catalog";
import { activityAnswersSchema as answersSchema } from "./schema";

describe("follow-up question ids", () => {
  it("are unique across every activity", () => {
    const ids = allActivities.flatMap((a) => a.followUps.map((q) => q.id));
    expect(ids.length).toBe(new Set(ids).size);
  });

  it("accepts every option of every question, one activity at a time", () => {
    for (const a of allActivities) {
      for (const q of a.followUps) {
        const picked = q.kind === "single" ? [q.options[0].id] : q.options.map((o) => o.id);
        const r = answersSchema.safeParse({ selected: [a.id], answers: { [q.id]: picked }, notes: {} });
        expect(r.success, `${q.id}`).toBe(true);
      }
    }
  });

  it("saves the teaching answers from the bug report", () => {
    const r = answersSchema.safeParse({
      selected: ["teaching"],
      answers: { "teaching.who": ["students"], "teaching.ways": ["giving-advice"], "teaching.duration": ["once-or-twice"], "teaching.how": ["with-help-or-guidance"], "teaching.often": ["a-few-times"], "teaching.result": ["not-yet"] },
      notes: { teaching: "nothing" },
    });
    expect(r.success).toBe(true);
  });

  it("moves old 'How do you usually help?' answers to their new id", () => {
    const r = answersSchema.parse({ selected: ["teaching"], answers: { "teaching.how": ["mentoring", "giving-advice"] }, notes: {} });
    expect(r.answers["teaching.ways"]).toEqual(["mentoring", "giving-advice"]);
    expect(r.answers["teaching.how"]).toBeUndefined();
  });
});
