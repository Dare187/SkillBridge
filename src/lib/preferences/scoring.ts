import { z } from "zod";
import { dimensions, questions, settings, type DimensionKey, type SettingKey } from "./questions";

const scaleIds = questions.filter((q) => q.kind === "scale").map((q) => q.id);

export const preferenceAnswersSchema = z.object({
  scale: z.record(z.string(), z.number().int().min(-2).max(2)).refine(
    (scale) => scaleIds.every((id) => id in scale) && Object.keys(scale).every((id) => scaleIds.includes(id)),
    "Answer every question",
  ),
  setting: z.enum(Object.keys(settings) as [SettingKey, ...SettingKey[]]),
});

export type PreferenceAnswers = z.infer<typeof preferenceAnswersSchema>;

export type Strength = "strong" | "leaning" | "balanced";

export type DimensionResult = {
  key: DimensionKey;
  label: string;
  /** -1 (fully "low" pole) to +1 (fully "high" pole). */
  score: number;
  strength: Strength;
  /** Plain-language summary, e.g. "Leans collaborative". */
  summary: string;
};

export type PreferenceResult = {
  dimensions: DimensionResult[];
  setting: { key: SettingKey; label: string };
  version: 1;
};

function describe(key: DimensionKey, score: number): { strength: Strength; summary: string } {
  const dim = dimensions[key];
  const magnitude = Math.abs(score);
  if (magnitude < 0.25) return { strength: "balanced", summary: `Comfortable both ways (${dim.low.toLowerCase()} and ${dim.high.toLowerCase()})` };
  const pole = score < 0 ? dim.low : dim.high;
  return magnitude >= 0.75
    ? { strength: "strong", summary: `Clear preference: ${pole.toLowerCase()}` }
    : { strength: "leaning", summary: `Leans ${pole.toLowerCase()}` };
}

/** Deterministic scoring: no AI involved, so the same answers always give the same result. */
export function scorePreferences(answers: PreferenceAnswers): PreferenceResult {
  const totals = new Map<DimensionKey, { sum: number; count: number }>();

  for (const q of questions) {
    if (q.kind !== "scale") continue;
    const raw = answers.scale[q.id];
    const value = q.reversed ? -raw : raw;
    const t = totals.get(q.dimension) ?? { sum: 0, count: 0 };
    totals.set(q.dimension, { sum: t.sum + value, count: t.count + 1 });
  }

  const result = (Object.keys(dimensions) as DimensionKey[]).map((key) => {
    const t = totals.get(key)!;
    const score = Math.round((t.sum / t.count / 2) * 100) / 100;
    return { key, label: dimensions[key].label, score, ...describe(key, score) };
  });

  return {
    dimensions: result,
    setting: { key: answers.setting, label: settings[answers.setting] },
    version: 1,
  };
}
