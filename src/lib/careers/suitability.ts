import type { ApplicationLevel } from "@/lib/skills/schema";
import { z } from "zod";

/**
 * The career suitability score from the career engine spec: a weighted mix out of 100. Three parts
 * come straight from the evidence (skills, experience, interests); three are judged by the AI and
 * clamped (working style, education, future relevance). It is an indicative recommendation score,
 * not a chance of success, and it is rounded to the nearest 5 to avoid false precision.
 */
export const suitabilityParts = [
  { key: "personality", label: "Working-style fit", weight: 20 },
  { key: "skills", label: "Transferable skills you have", weight: 20 },
  { key: "experience", label: "Experience and shown ability", weight: 20 },
  { key: "interests", label: "Interests and aspirations", weight: 15 },
  { key: "education", label: "Education and learning base", weight: 10 },
  { key: "opportunity", label: "Opportunity and future relevance", weight: 15 },
] as const;
export type SuitabilityKey = (typeof suitabilityParts)[number]["key"];

export const suitabilitySchema = z.object({
  total: z.number().int().min(0).max(100),
  parts: z.array(
    z.object({
      key: z.enum(suitabilityParts.map((p) => p.key) as [SuitabilityKey, ...SuitabilityKey[]]),
      /** 1 to 5. */
      score: z.number().min(1).max(5),
      note: z.string().max(240),
      /** Not enough information: a neutral middle score was used. */
      insufficient: z.boolean(),
    }),
  ),
});
export type Suitability = z.infer<typeof suitabilitySchema>;

const clamp = (n: number) => Math.min(5, Math.max(1, Math.round(n * 2) / 2));

export function suitabilityTotal(parts: Suitability["parts"]): number {
  const raw = suitabilityParts.reduce((sum, p) => sum + p.weight * ((parts.find((x) => x.key === p.key)?.score ?? 3) / 5), 0);
  return Math.round(raw / 5) * 5;
}

export type SuitabilityEvidence = {
  /** Matched skills the person has shown or reported. */
  matched: Array<{ type: "demonstrated" | "self-reported"; application?: ApplicationLevel }>;
  essentialGaps: number;
  inInterests: boolean;
  hasInterests: boolean;
  ai: { personality: number; personalityReason: string; education: number; educationReason: string; opportunity: number; opportunityReason: string };
};

export function computeSuitability(e: SuitabilityEvidence): Suitability {
  const m = e.matched.length;
  // Experience counts how skills were actually used: theory alone adds little, repeated use the most.
  const used = e.matched.map((x) => x.application ?? (x.type === "demonstrated" ? "independent" : "theoretical"));
  const weight = { theoretical: 0.25, assisted: 0.75, independent: 1.5, repeated: 2 } as const;
  const d = used.filter((a) => a === "independent" || a === "repeated").length;
  const theory = used.filter((a) => a === "theoretical").length;
  const aiPart = (score: number, note: string, fallback: string) =>
    score >= 1 ? { score: clamp(score), note: note || fallback, insufficient: false } : { score: 3, note: "Not enough information yet, so a middle score was used.", insufficient: true };
  const parts: Suitability["parts"] = [
    { key: "personality", ...aiPart(e.ai.personality, e.ai.personalityReason, "Based on how you said you like to work.") },
    { key: "skills", score: clamp(1 + (4 * m) / Math.max(1, m + e.essentialGaps)), note: `${m} matching skill${m === 1 ? "" : "s"}, ${e.essentialGaps} essential to build.`, insufficient: false },
    {
      key: "experience",
      score: clamp(1 + Math.min(4, used.reduce((sum, a) => sum + weight[a], 0))),
      note: d
        ? `${d} of these done on your own${theory ? `, ${theory} known in theory only` : ""}.`
        : theory === m
          ? "Your matching skills are known in theory so far, not yet shown in practice."
          : "Your matching skills have been practised with help so far.",
      insufficient: false,
    },
    e.hasInterests
      ? { key: "interests", score: e.inInterests ? 5 : 2, note: e.inInterests ? "You said you're interested in this area." : "Not one of the areas you picked, but worth a look.", insufficient: false }
      : { key: "interests", score: 3, note: "You haven't picked interest areas yet, so a middle score was used.", insufficient: true },
    { key: "education", ...aiPart(e.ai.education, e.ai.educationReason, "Based on what you told us about your learning.") },
    { key: "opportunity", ...aiPart(e.ai.opportunity, e.ai.opportunityReason, "Based on demand for this work.") },
  ];
  return { total: suitabilityTotal(parts), parts };
}
