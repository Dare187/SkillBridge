import { describe, expect, it } from "vitest";
import { questions } from "./questions";
import { preferenceAnswersSchema, scorePreferences, type PreferenceAnswers } from "./scoring";

const scaleIds = questions.filter((q) => q.kind === "scale").map((q) => q.id);
const allAnswers = (value: number): PreferenceAnswers => ({
  scale: Object.fromEntries(scaleIds.map((id) => [id, value])),
  setting: "remote",
});

describe("work-preference check", () => {
  it("has 10 questions covering every dimension twice except pace", () => {
    expect(questions).toHaveLength(10);
    const counts: Record<string, number> = {};
    for (const q of questions) if (q.kind === "scale") counts[q.dimension] = (counts[q.dimension] ?? 0) + 1;
    expect(counts).toEqual({ teamwork: 2, thinking: 2, structure: 2, focus: 2, pace: 1 });
  });

  it("treats reversed questions as pointing the other way", () => {
    // Answering "B" to everything: unreversed questions push high, reversed push low, so 2-question dimensions balance out.
    const result = scorePreferences(allAnswers(2));
    const byKey = Object.fromEntries(result.dimensions.map((d) => [d.key, d]));
    expect(byKey.teamwork.score).toBe(0);
    expect(byKey.teamwork.strength).toBe("balanced");
    expect(byKey.pace.score).toBe(1);
    expect(byKey.pace.summary).toBe("Clear preference: steady and predictable");
  });

  it("reports a clear collaborative preference", () => {
    const answers = allAnswers(0);
    answers.scale.q_team_1 = -2; // A: work with a team
    answers.scale.q_team_2 = 2; // B (reversed): brainstorm together
    const teamwork = scorePreferences(answers).dimensions.find((d) => d.key === "teamwork")!;
    expect(teamwork.score).toBe(-1);
    expect(teamwork.summary).toBe("Clear preference: collaborative");
  });

  it("labels a mild preference as leaning", () => {
    const answers = allAnswers(0);
    answers.scale.q_think_1 = -2;
    answers.scale.q_think_2 = 0;
    const thinking = scorePreferences(answers).dimensions.find((d) => d.key === "thinking")!;
    expect(thinking.score).toBe(-0.5);
    expect(thinking.summary).toBe("Leans analytical");
  });

  it("is deterministic and keeps the chosen setting", () => {
    expect(scorePreferences(allAnswers(1))).toEqual(scorePreferences(allAnswers(1)));
    expect(scorePreferences(allAnswers(1)).setting.key).toBe("remote");
  });

  it("rejects incomplete, unknown or out-of-range answers", () => {
    const missing = allAnswers(0);
    delete missing.scale.q_pace;
    expect(preferenceAnswersSchema.safeParse(missing).success).toBe(false);
    expect(preferenceAnswersSchema.safeParse({ ...allAnswers(0), scale: { ...allAnswers(0).scale, extra: 1 } }).success).toBe(false);
    expect(preferenceAnswersSchema.safeParse(allAnswers(3)).success).toBe(false);
    expect(preferenceAnswersSchema.safeParse({ ...allAnswers(0), setting: "moon" }).success).toBe(false);
    expect(preferenceAnswersSchema.safeParse(allAnswers(-2)).success).toBe(true);
  });
});
