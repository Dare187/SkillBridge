import { describe, expect, it } from "vitest";
import { dimensionKeys, ratingQuestions } from "./questions";
import { leadingPreferences, levelFor, preferenceAnswersSchema, scorePreferences, type PreferenceAnswers } from "./scoring";

const allAnswers = (value: number): PreferenceAnswers => ({
  scale: Object.fromEntries(ratingQuestions.map((q) => [q.id, value])),
  setting: "remote",
});

describe("work-preference questionnaire", () => {
  it("has 8 rated statements covering all six dimensions", () => {
    expect(ratingQuestions).toHaveLength(8);
    const counts: Record<string, number> = {};
    for (const q of ratingQuestions) counts[q.dimension] = (counts[q.dimension] ?? 0) + 1;
    expect(counts).toEqual({ collaboration: 2, independence: 1, analytical: 1, creativity: 1, structure: 1, flexibility: 2 });
    expect(Object.keys(counts).sort()).toEqual([...dimensionKeys].sort());
  });

  it("uses the interpretation bands from the spec", () => {
    expect([5, 4.5, 4.1].map(levelFor)).toEqual(["strong", "strong", "strong"]);
    expect([4, 3.5, 3.1].map(levelFor)).toEqual(["moderate", "moderate", "moderate"]);
    expect([3, 2.5, 2.1].map(levelFor)).toEqual(["neutral", "neutral", "neutral"]);
    expect([2, 1.5, 1].map(levelFor)).toEqual(["low", "low", "low"]);
  });

  it("averages the questions for each dimension", () => {
    const answers = allAnswers(3);
    answers.scale.q_collab_1 = 5;
    answers.scale.q_collab_2 = 4; // (5 + 4) ÷ 2 = 4.5
    answers.scale.q_indep_1 = 2;
    const byKey = Object.fromEntries(scorePreferences(answers).dimensions.map((d) => [d.key, d]));
    expect(byKey.collaboration).toMatchObject({ average: 4.5, level: "strong", summary: "Strong preference for collaboration", questions: 2 });
    expect(byKey.independence).toMatchObject({ average: 2, level: "low" });
    expect(byKey.analytical).toMatchObject({ average: 3, level: "neutral", summary: "Neutral or mixed about analytical thinking" });
  });

  it("allows several strong preferences at once, even ones that sound opposite", () => {
    const result = scorePreferences(allAnswers(5));
    expect(leadingPreferences(result)).toHaveLength(6);
    expect(result.dimensions.every((d) => d.level === "strong")).toBe(true);
  });

  it("is deterministic and keeps the chosen setting", () => {
    expect(scorePreferences(allAnswers(4))).toEqual(scorePreferences(allAnswers(4)));
    expect(scorePreferences(allAnswers(4)).setting.key).toBe("remote");
  });

  it("rejects incomplete, unknown, old-format or out-of-range answers", () => {
    const missing = allAnswers(3);
    delete missing.scale.q_flex_2;
    expect(preferenceAnswersSchema.safeParse(missing).success).toBe(false);
    expect(preferenceAnswersSchema.safeParse({ ...allAnswers(3), scale: { ...allAnswers(3).scale, q_team_1: 2 } }).success).toBe(false);
    expect(preferenceAnswersSchema.safeParse(allAnswers(0)).success).toBe(false);
    expect(preferenceAnswersSchema.safeParse(allAnswers(6)).success).toBe(false);
    expect(preferenceAnswersSchema.safeParse({ ...allAnswers(3), setting: "moon" }).success).toBe(false);
    expect(preferenceAnswersSchema.safeParse(allAnswers(1)).success).toBe(true);
  });
});
