import { applicationInfo, confidenceBand, skillAnalysisSchema, skillId, type ApplicationLevel, type Confidence, type ModelSkillAnalysis, type SkillAnalysis, type SkillType } from "./schema";
import { figureGuard, knownFigures } from "@/lib/ai/figures";
import type { EvidenceSource } from "./sources";

const normalise = (s: string) =>
  s
    .toLowerCase()
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[–—]/g, "-")
    .replace(/[^\p{L}\p{N}'"-]+/gu, " ")
    .trim();

/** A quote counts as evidence only if it appears in the cited source (ignoring case, punctuation and an ellipsis). */
export function quoteAppearsIn(quote: string, text: string): boolean {
  const haystack = normalise(text);
  const parts = quote
    .split(/\.\.\.|…/)
    .map(normalise)
    .filter((p) => p.length > 0);
  return parts.length > 0 && parts.every((p) => p.length >= 3 && haystack.includes(p));
}

/** Engagement numbers are never evidence of competence. */
const ENGAGEMENT = /\b(followers|subscribers|likes|view counts?|github stars|engagement|went viral)\b/i;

const rank: Record<Confidence, number> = { low: 0, medium: 1, high: 2 };

const capApp = (a: ApplicationLevel, max: ApplicationLevel): ApplicationLevel => (applicationInfo[a].n > applicationInfo[max].n ? max : a);
/** The activity card a source belongs to ("activity:selling", "answer:selling.how", "note:selling"), if any. */
const activityOf = (sourceId: string) => /^(?:activity|answer|note):([a-z]+)/.exec(sourceId)?.[1] ?? null;

/**
 * 0–100 evidence confidence, from the quality, specificity and consistency of the evidence, not from how
 * impressive the skill sounds. Self-reported labels alone never score high.
 */
export function confidenceScore(
  type: SkillType,
  application: ApplicationLevel,
  evidence: Array<{ sourceId: string; quote: string }>,
  byId: Map<string, EvidenceSource>,
): number {
  const distinct = new Set(evidence.map((e) => e.sourceId)).size;
  const concrete = evidence.filter((e) => byId.get(e.sourceId)?.concrete).length;
  let score = { demonstrated: 45, "self-reported": 25, inferred: 10 }[type];
  score += Math.min(20, (evidence.length - 1) * 10);
  if (distinct >= 2) score += 10;
  if (concrete >= 2) score += 10;
  if (evidence.some((e) => e.quote.length >= 40)) score += 5;
  score += { theoretical: 0, assisted: 0, independent: 5, repeated: 10 }[application];
  const max = { demonstrated: 95, "self-reported": 55, inferred: 30 }[type];
  return Math.max(5, Math.min(max, score));
}

/**
 * Apply SkillBridge's rules to a model response before anything is shown:
 * - every piece of evidence must cite a real source and, for text sources, quote words that are actually in it
 * - skills without valid evidence are removed (we never show unsupported claims)
 * - "demonstrated" needs concrete evidence (a story, document or screenshot); otherwise it becomes "self-reported"
 * - how it was applied (theory, with help, on their own, repeatedly) is capped by the evidence and their own answers
 * - confidence is a 0–100 score from the evidence: self-reported tops out at 55 (medium), inferred at 30 (low),
 *   and high (70+) needs demonstrated work with more than one piece of evidence
 * - duplicates are merged by name
 * - sentences with figures the person never gave (years, counts, percentages, money) are dropped from every
 *   text field, so nothing invented is shown; forward-looking text (next steps, questions, skills to develop)
 *   may set targets such as "2 hours a week", but any claim in it about the person must be grounded too
 * Returns null if nothing trustworthy remains.
 */
export function validateSkillAnalysis(
  raw: ModelSkillAnalysis,
  sources: EvidenceSource[],
): { analysis: SkillAnalysis; removedClaims: number } | null {
  const byId = new Map(sources.map((s) => [s.id, s]));
  let removed = 0;
  const figures = figureGuard(knownFigures(...sources.map((s) => `${s.label} ${s.text}`)), (t) => ENGAGEMENT.test(t));
  /** Text about the person, without sentences that use figures they never gave. */
  const grounded = figures.about;
  const seen = new Set<string>();
  const skills: SkillAnalysis["skills"] = [];

  for (const skill of raw.skills) {
    const name = skill.name.trim().slice(0, 60);
    const id = skillId(name);
    // A skill name with an invented figure ("10 years of sales") is a claim we can't support.
    if (name.length < 2 || !id || seen.has(id) || !figures.ok(name)) {
      removed++;
      continue;
    }

    const evidence: SkillAnalysis["skills"][number]["evidence"] = [];
    const used = new Set<string>();
    for (const ev of skill.evidence) {
      const source = byId.get(ev.sourceId);
      const quote = ev.quote.trim();
      const ok =
        !!source &&
        quote.length >= 3 &&
        (source.kind === "image" ? quote.length <= 200 : quote.length <= 400 && quoteAppearsIn(quote, source.text));
      if (!ok) {
        removed++;
        continue;
      }
      if (evidence.length < 4 && !used.has(`${source.id}|${normalise(quote)}`)) {
        used.add(`${source.id}|${normalise(quote)}`);
        evidence.push({ sourceId: source.id, kind: source.kind, label: source.label, quote });
      }
    }

    if (evidence.length === 0) {
      removed++;
      continue;
    }

    const concrete = evidence.some((e) => byId.get(e.sourceId)!.concrete);
    let type: SkillType = skill.type;
    if (type === "demonstrated" && !concrete) type = "self-reported";

    // How it was applied follows the evidence and the person's own answers about it.
    const distinctSources = new Set(evidence.map((e) => e.sourceId)).size;
    let application: ApplicationLevel = skill.application;
    if (type === "inferred") application = "theoretical";
    if (application === "repeated" && (type !== "demonstrated" || distinctSources < 2)) application = "independent";
    const acts = [...new Set(evidence.map((e) => activityOf(e.sourceId)))];
    if (acts.length === 1 && acts[0] && evidence.every((e) => activityOf(e.sourceId) === acts[0])) {
      // Only backed by one activity card: respect what the person said about how they did it.
      const how = byId.get(`answer:${acts[0]}.how`)?.text ?? "";
      if (/learned about it/i.test(how)) application = "theoretical";
      else if (/with help/i.test(how)) application = capApp(application, "assisted");
      else if (!how) application = capApp(application, "assisted");
    }

    // Confidence is a 0–100 score from the evidence; High / Medium / Low is its band.
    const score = confidenceScore(type, application, evidence, byId);
    const confidence = confidenceBand(score);

    // Levels follow the evidence: inferred skills are beginner, self-reported ones at most intermediate,
    // and "advanced" needs demonstrated work backed by two separate sources.
    let level = skill.level;
    if (type === "inferred") level = "beginner";
    if (type === "self-reported" && level === "advanced") level = "intermediate";
    if (level === "advanced" && new Set(evidence.map((e) => e.sourceId)).size < 2) level = "intermediate";

    seen.add(id);
    const nextStep = figures.plan(skill.nextStep.trim());
    const explanation = grounded(skill.explanation.trim());
    const transferableTo = skill.transferable ? grounded(skill.transferableTo.trim()) : "";
    skills.push({
      id,
      name,
      category: skill.category,
      type,
      explanation: (explanation.length >= 10 ? explanation : `Based on what you told us in "${evidence[0].label}".`).slice(0, 500),
      confidence,
      level,
      application,
      confidenceScore: score,
      evidence,
      nextStep: nextStep.length >= 5 ? nextStep.slice(0, 240) : null,
      hidden: skill.hidden,
      transferable: skill.transferable,
      transferableTo: skill.transferable && transferableTo.length >= 3 ? transferableTo.slice(0, 200) : null,
    });
  }

  const order: Record<SkillType, number> = { demonstrated: 0, "self-reported": 1, inferred: 2 };
  skills.sort((a, b) => order[a.type] - order[b.type] || (b.confidenceScore ?? 0) - (a.confidenceScore ?? 0) || rank[b.confidence] - rank[a.confidence]);

  const moreInfoRequests = raw.moreInfoRequests
    .map((q) => figures.plan(q.trim()))
    .filter((q) => q.length >= 5 && q.length <= 200)
    .slice(0, 3);

  // Skills to develop must be new skills, never ones we just said they have.
  const have = new Set(skills.map((s) => s.id));
  const skillsToDevelop: SkillAnalysis["skillsToDevelop"] = [];
  for (const g of raw.skillsToDevelop) {
    const name = g.name.trim();
    const reason = figures.plan(g.reason.trim());
    if (name.length < 2 || name.length > 60 || reason.length < 10 || have.has(skillId(name)) || ENGAGEMENT.test(reason) || !figures.ok(name)) {
      removed++;
      continue;
    }
    have.add(skillId(name));
    skillsToDevelop.push({ name, reason: reason.slice(0, 300) });
  }

  const careerApplications = raw.careerApplications
    .map((c) => ({ title: figures.plan(c.title.trim()), explanation: grounded(c.explanation.trim()) }))
    .filter((c) => {
      const ok = c.title.length >= 3 && c.title.length <= 80 && c.explanation.length >= 10 && !ENGAGEMENT.test(c.explanation);
      if (!ok) removed++;
      return ok;
    })
    .map((c) => ({ ...c, explanation: c.explanation.slice(0, 300) }));

  const parsed = skillAnalysisSchema.safeParse({
    summary: (grounded(raw.summary.trim()) || "Here are the skills we found in what you told us.").slice(0, 800),
    skills: skills.slice(0, 15),
    moreInfoRequests,
    skillsToDevelop: skillsToDevelop.slice(0, 4),
    careerApplications: careerApplications.slice(0, 4),
  });
  if (!parsed.success) return null;
  return { analysis: parsed.data, removedClaims: removed + figures.removed };
}
