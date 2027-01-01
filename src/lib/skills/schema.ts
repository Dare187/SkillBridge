import { z } from "zod";
import { sourceKinds } from "./sources";

/** The eight skill groups used across SkillBridge. */
export const skillCategories = [
  "Technical",
  "Analytical and cognitive",
  "Communication and interpersonal",
  "Leadership and management",
  "Creative",
  "Operational and organisational",
  "Commercial and entrepreneurial",
  "Digital and technology",
] as const;
export type SkillCategory = (typeof skillCategories)[number];

/** Categories used before the career engine spec, mapped to the current ones (for saved data). */
export const legacyCategories: Record<string, SkillCategory> = {
  Communication: "Communication and interpersonal",
  Interpersonal: "Communication and interpersonal",
  "Organisation and planning": "Operational and organisational",
  "Analytical and problem-solving": "Analytical and cognitive",
  "Technical and digital": "Digital and technology",
  "Business and commercial": "Commercial and entrepreneurial",
  Leadership: "Leadership and management",
};
const categoryField = z.preprocess((v) => (typeof v === "string" && v in legacyCategories ? legacyCategories[v] : v), z.enum(skillCategories));

/**
 * How developed a skill looks from the evidence. Informal or introductory use is never "advanced":
 * advanced needs several pieces of concrete, demonstrated evidence.
 */
export const skillLevels = ["beginner", "intermediate", "advanced"] as const;
export type SkillLevel = (typeof skillLevels)[number];

/**
 * How the skill has been applied, kept separate from proficiency (level). Repeated use doesn't by itself mean advanced.
 * theoretical: studied or understood, no practical use shown. assisted: used with guidance or supervision.
 * independent: used on their own to finish a task or solve a problem. repeated: used across several situations or with results.
 */
export const applicationLevels = ["theoretical", "assisted", "independent", "repeated"] as const;
export type ApplicationLevel = (typeof applicationLevels)[number];
export const applicationInfo: Record<ApplicationLevel, { n: number; label: string; short: string; detail: string }> = {
  theoretical: { n: 1, label: "Theoretical knowledge", short: "Understood", detail: "Studied or understood, but not yet shown in practice." },
  assisted: { n: 2, label: "Assisted application", short: "Practised with help", detail: "Used with guidance, supervision or help." },
  independent: { n: 3, label: "Independent demonstration", short: "Done on your own", detail: "Used on your own to finish a task or solve a problem." },
  repeated: { n: 4, label: "Repeated and proven application", short: "Done repeatedly", detail: "Used across several situations, or with results you can point to." },
};
/** Older analyses have no application level; this is the closest reading of their type. */
export const applicationOf = (s: { application?: ApplicationLevel | null; type: SkillType }): ApplicationLevel =>
  s.application ?? (s.type === "demonstrated" ? "independent" : "theoretical");

export const confidenceLevels = ["high", "medium", "low"] as const;
/** The 0–100 evidence score and its High / Medium / Low band move together. */
export const confidenceBand = (score: number): Confidence => (score >= 70 ? "high" : score >= 40 ? "medium" : "low");
export type Confidence = (typeof confidenceLevels)[number];

/**
 * demonstrated: shown in concrete work the person described, uploaded or connected.
 * self-reported: based on what they ticked or told us, without detail we can check.
 * inferred: not shown yet; the AI thinks it is within reach from what they've done.
 * None of these means "verified": an AI reading evidence doesn't verify a skill.
 */
export const skillTypes = ["demonstrated", "self-reported", "inferred"] as const;
export type SkillType = (typeof skillTypes)[number];

/**
 * Shape requested from the model (via structured outputs). Kept free of length limits,
 * which structured outputs don't enforce; `validateSkillAnalysis` applies the real rules.
 */
export const modelSkillAnalysisSchema = z.object({
  summary: z.string(),
  skills: z.array(
    z.object({
      name: z.string(),
      category: z.enum(skillCategories),
      type: z.enum(skillTypes),
      explanation: z.string(),
      confidence: z.enum(confidenceLevels),
      level: z.enum(skillLevels),
      application: z.enum(applicationLevels),
      evidence: z.array(z.object({ sourceId: z.string(), quote: z.string() })),
      nextStep: z.string(),
      /** The person didn't name this skill themselves; it was found in what they described. */
      hidden: z.boolean(),
      transferable: z.boolean(),
      /** Where else the skill applies, e.g. "retail, office admin and customer support". */
      transferableTo: z.string(),
    }),
  ),
  moreInfoRequests: z.array(z.string()),
  /** Skills not yet shown that would widen the person's options. Never presented as skills they have. */
  skillsToDevelop: z.array(z.object({ name: z.string(), reason: z.string() })),
  /** Broad ways their skills could be used in work. Not job offers. */
  careerApplications: z.array(z.object({ title: z.string(), explanation: z.string() })),
});

export type ModelSkillAnalysis = z.infer<typeof modelSkillAnalysisSchema>;

const evidenceSchema = z.object({
  sourceId: z.string(),
  kind: z.enum(sourceKinds),
  label: z.string(),
  /** Exact words from the source, or for an image, a short description of what it shows. */
  quote: z.string().min(3).max(400),
});

/** What we store and show, after validation. */
export const skillAnalysisSchema = z.object({
  summary: z.string().min(1).max(800),
  skills: z
    .array(
      z.object({
        id: z.string(),
        name: z.string().min(2).max(60),
        category: z.enum(skillCategories),
        type: z.enum(skillTypes),
        explanation: z.string().min(10).max(500),
        confidence: z.enum(confidenceLevels),
        evidence: z.array(evidenceSchema).min(1).max(4),
        nextStep: z.string().max(240).nullable(),
        // Added after the first release, so older saved analyses default these.
        hidden: z.boolean().default(false),
        transferable: z.boolean().default(false),
        transferableTo: z.string().max(200).nullable().default(null),
        level: z.enum(skillLevels).default("beginner"),
        application: z.enum(applicationLevels).nullable().default(null),
        /** 0–100: how well the evidence supports the classification (quality, specificity, consistency). Worked out by rules. */
        confidenceScore: z.number().int().min(0).max(100).nullable().default(null),
      }),
    )
    .min(1)
    .max(15),
  moreInfoRequests: z.array(z.string().min(5).max(200)).max(3),
  skillsToDevelop: z
    .array(z.object({ name: z.string().min(2).max(60), reason: z.string().min(10).max(300) }))
    .max(4)
    .default([]),
  careerApplications: z
    .array(z.object({ title: z.string().min(3).max(80), explanation: z.string().min(10).max(300) }))
    .max(4)
    .default([]),
});

export type SkillAnalysis = z.infer<typeof skillAnalysisSchema>;
export type IdentifiedSkill = SkillAnalysis["skills"][number];

export type StoredSkillAnalysis = {
  /** Bumped when the stored shape changes; older records are treated as missing. */
  version: 3;
  analysis: SkillAnalysis;
  /** "live" = generated by the AI model; "demo" = sample analysis built without an AI key. */
  mode: "live" | "demo";
  /** Which AI made it, when it wasn't the main one. */
  engine?: "cloudflare";
  /** The AI was asked but was busy, so these come from the rules. */
  aiBusy?: boolean;
  /** Why the AI didn't answer (see CloudflareAnswer), shown so a setup mistake can be told from a busy day. */
  aiCode?: string;
  /** Hash of everything the analysis was built from, to detect when it's out of date. */
  inputHash: string;
  createdAt: string;
  /** How many model claims were removed by validation (e.g. quotes not found in the person's own words). */
  removedClaims: number;
};

export const MAX_ADDED_EVIDENCE = 3;

/** The person's decisions on discovered skills, keyed by skill id. Survives re-runs. */
export const skillDecisionSchema = z.object({
  status: z.enum(["confirmed", "removed"]),
  name: z.string().trim().min(2).max(60).optional(),
  explanation: z.string().trim().min(10).max(500).optional(),
  /** Present for skills the person added themselves. */
  manual: z.object({ category: categoryField, createdAt: z.string() }).optional(),
  /** Examples the person wrote to back this skill up. Read by the next analysis as their own words. */
  addedEvidence: z.array(z.string().trim().min(1).max(500)).max(MAX_ADDED_EVIDENCE).optional(),
});
export const skillReviewSchema = z.record(z.string().max(80), skillDecisionSchema);
export type SkillDecision = z.infer<typeof skillDecisionSchema>;
export type SkillReview = z.infer<typeof skillReviewSchema>;

export const skillReviewActionSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("confirm"), skillId: z.string().max(80) }),
  z.object({ action: z.literal("remove"), skillId: z.string().max(80) }),
  z.object({ action: z.literal("reset"), skillId: z.string().max(80) }),
  z.object({
    action: z.literal("add"),
    name: z.string().trim().min(2, "Give the skill a name").max(60, "Keep the name under 60 characters"),
    category: z.enum(skillCategories),
    explanation: z.string().trim().min(10, "Say briefly where you've used it").max(500, "Keep this under 500 characters"),
  }),
  z.object({
    action: z.literal("evidence"),
    skillId: z.string().max(80),
    texts: z
      .array(z.string().trim().min(20, "Add a sentence or two: what you did, and what came of it").max(500, "Keep this under 500 characters"))
      .max(MAX_ADDED_EVIDENCE, `Add up to ${MAX_ADDED_EVIDENCE} examples`),
  }),
  z.object({
    action: z.literal("edit"),
    skillId: z.string().max(80),
    name: z.string().trim().min(2, "Give the skill a name").max(60, "Keep the name under 60 characters"),
    explanation: z.string().trim().min(10, "Add a sentence about it").max(500, "Keep this under 500 characters"),
  }),
]);

export const manualSkillId = (name: string) => `manual:${skillId(name)}`;

/** Stable id for a skill, so decisions carry over when the analysis is re-run. */
export const skillId = (name: string) =>
  name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 80);

/**
 * Skills that go into the person's profile: everything not removed, with the person's edits applied.
 * Unconfirmed skills are included but labelled, so later stages can weigh them accordingly.
 */
export function profileSkills(analysis: SkillAnalysis | null, review: SkillReview) {
  const discovered = (analysis?.skills ?? [])
    .filter((s) => review[s.id]?.status !== "removed")
    .map((s) => {
      const d = review[s.id];
      return {
        ...s,
        name: d?.name ?? s.name,
        explanation: d?.explanation ?? s.explanation,
        confirmed: d?.status === "confirmed",
        editedByYou: !!(d?.name || d?.explanation),
        addedByYou: false,
      };
    });
  return [...discovered, ...manualSkills(review)];
}

/** Skills the person added themselves: self-reported, confirmed by them, no AI evidence. */
export function manualSkills(review: SkillReview) {
  return Object.entries(review)
    .filter(([, d]) => d.manual && d.status !== "removed")
    .map(([id, d]) => ({
      id,
      name: d.name!,
      category: d.manual!.category,
      type: "self-reported" as const,
      explanation: d.explanation!,
      confidence: "low" as Confidence,
      level: "beginner" as SkillLevel,
      application: "theoretical" as ApplicationLevel,
      confidenceScore: 15 as number | null,
      evidence: [] as IdentifiedSkill["evidence"],
      nextStep: null,
      hidden: false,
      transferable: false,
      transferableTo: null,
      confirmed: true,
      editedByYou: false,
      addedByYou: true,
    }));
}
