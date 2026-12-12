import { z } from "zod";
import { dimensionKeys, dimensions, ratingQuestions, settings, type DimensionKey, type SettingKey } from "./questions";

const ratingIds = ratingQuestions.map((q) => q.id);

export const preferenceAnswersSchema = z.object({
  /** Question id → rating from 1 (strongly disagree) to 5 (strongly agree). */
  scale: z.record(z.string(), z.number().int().min(1).max(5)).refine(
    (scale) => ratingIds.every((id) => id in scale) && Object.keys(scale).every((id) => ratingIds.includes(id)),
    "Answer every question",
  ),
  setting: z.enum(Object.keys(settings) as [SettingKey, ...SettingKey[]]),
});

export type PreferenceAnswers = z.infer<typeof preferenceAnswersSchema>;

/** Interpretation bands from the spec: 4.1–5.0 strong, 3.1–4.0 moderate, 2.1–3.0 neutral or mixed, 1.0–2.0 low. */
export type PreferenceLevel = "strong" | "moderate" | "neutral" | "low";

export const levelLabels: Record<PreferenceLevel, string> = {
  strong: "Strong preference",
  moderate: "Moderate preference",
  neutral: "Neutral or mixed",
  low: "Low preference",
};

export function levelFor(average: number): PreferenceLevel {
  if (average >= 4.1) return "strong";
  if (average >= 3.1) return "moderate";
  if (average >= 2.1) return "neutral";
  return "low";
}

export type DimensionResult = {
  key: DimensionKey;
  label: string;
  /** Total score ÷ number of questions for this dimension, from 1.0 to 5.0. */
  average: number;
  level: PreferenceLevel;
  /** e.g. "Strong preference for collaboration". */
  summary: string;
  questions: number;
};

export type PreferenceResult = {
  dimensions: DimensionResult[];
  setting: { key: SettingKey; label: string };
  version: 2;
};

function summaryFor(key: DimensionKey, level: PreferenceLevel): string {
  const name = dimensions[key].label.toLowerCase();
  if (level === "neutral") return `Neutral or mixed about ${name}`;
  return `${levelLabels[level]} for ${name}`;
}

/** Deterministic scoring: no AI involved, so the same answers always give the same result. */
export function scorePreferences(answers: PreferenceAnswers): PreferenceResult {
  const result = dimensionKeys.map((key) => {
    const qs = ratingQuestions.filter((q) => q.dimension === key);
    const total = qs.reduce((sum, q) => sum + answers.scale[q.id], 0);
    const average = Math.round((total / qs.length) * 10) / 10;
    const level = levelFor(average);
    return { key, label: dimensions[key].label, average, level, summary: summaryFor(key, level), questions: qs.length };
  });
  return { dimensions: result, setting: { key: answers.setting, label: settings[answers.setting] }, version: 2 };
}

/** Dimensions with a strong or moderate preference, strongest first. More than one can be strong. */
export function leadingPreferences(result: PreferenceResult): DimensionResult[] {
  return result.dimensions.filter((d) => d.level === "strong" || d.level === "moderate").sort((a, b) => b.average - a.average);
}
