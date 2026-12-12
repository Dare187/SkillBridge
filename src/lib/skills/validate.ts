import { skillAnalysisSchema, skillId, type Confidence, type ModelSkillAnalysis, type SkillAnalysis, type SkillType } from "./schema";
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
const cap = (c: Confidence, max: Confidence): Confidence => (rank[c] > rank[max] ? max : c);

/**
 * Apply SkillBridge's rules to a model response before anything is shown:
 * - every piece of evidence must cite a real source and, for text sources, quote words that are actually in it
 * - skills without valid evidence are removed (we never show unsupported claims)
 * - "demonstrated" needs concrete evidence (a story, document or screenshot); otherwise it becomes "self-reported"
 * - confidence follows the evidence: self-reported skills are at most "medium", inferred skills "low",
 *   and "high" needs at least two separate pieces of evidence
 * - duplicates are merged by name
 * Returns null if nothing trustworthy remains.
 */
export function validateSkillAnalysis(
  raw: ModelSkillAnalysis,
  sources: EvidenceSource[],
): { analysis: SkillAnalysis; removedClaims: number } | null {
  const byId = new Map(sources.map((s) => [s.id, s]));
  let removed = 0;
  const seen = new Set<string>();
  const skills: SkillAnalysis["skills"] = [];

  for (const skill of raw.skills) {
    const name = skill.name.trim().slice(0, 60);
    const id = skillId(name);
    if (name.length < 2 || !id || seen.has(id)) {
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

    let confidence = skill.confidence;
    if (type === "self-reported") confidence = cap(confidence, "medium");
    if (type === "inferred") confidence = "low";
    if (confidence === "high" && new Set(evidence.map((e) => e.sourceId)).size < 2) confidence = "medium";

    // Levels follow the evidence: inferred skills are beginner, self-reported ones at most intermediate,
    // and "advanced" needs demonstrated work backed by two separate sources.
    let level = skill.level;
    if (type === "inferred") level = "beginner";
    if (type === "self-reported" && level === "advanced") level = "intermediate";
    if (level === "advanced" && new Set(evidence.map((e) => e.sourceId)).size < 2) level = "intermediate";

    seen.add(id);
    const nextStep = skill.nextStep.trim();
    skills.push({
      id,
      name,
      category: skill.category,
      type,
      explanation: skill.explanation.trim().slice(0, 500),
      confidence,
      level,
      evidence,
      nextStep: nextStep.length >= 5 ? nextStep.slice(0, 240) : null,
      hidden: skill.hidden,
      transferable: skill.transferable,
      transferableTo: skill.transferable && skill.transferableTo.trim().length >= 3 ? skill.transferableTo.trim().slice(0, 200) : null,
    });
  }

  const order: Record<SkillType, number> = { demonstrated: 0, "self-reported": 1, inferred: 2 };
  skills.sort((a, b) => order[a.type] - order[b.type] || rank[b.confidence] - rank[a.confidence]);

  const moreInfoRequests = raw.moreInfoRequests
    .map((q) => q.trim())
    .filter((q) => q.length >= 5 && q.length <= 200)
    .slice(0, 3);

  // Skills to develop must be new skills, never ones we just said they have.
  const have = new Set(skills.map((s) => s.id));
  const skillsToDevelop: SkillAnalysis["skillsToDevelop"] = [];
  for (const g of raw.skillsToDevelop) {
    const name = g.name.trim();
    const reason = g.reason.trim();
    if (name.length < 2 || name.length > 60 || reason.length < 10 || have.has(skillId(name)) || ENGAGEMENT.test(reason)) {
      removed++;
      continue;
    }
    have.add(skillId(name));
    skillsToDevelop.push({ name, reason: reason.slice(0, 300) });
  }

  const careerApplications = raw.careerApplications
    .map((c) => ({ title: c.title.trim(), explanation: c.explanation.trim() }))
    .filter((c) => {
      const ok = c.title.length >= 3 && c.title.length <= 80 && c.explanation.length >= 10 && !ENGAGEMENT.test(c.explanation);
      if (!ok) removed++;
      return ok;
    })
    .map((c) => ({ ...c, explanation: c.explanation.slice(0, 300) }));

  const parsed = skillAnalysisSchema.safeParse({
    summary: raw.summary.trim().slice(0, 800),
    skills: skills.slice(0, 15),
    moreInfoRequests,
    skillsToDevelop: skillsToDevelop.slice(0, 4),
    careerApplications: careerApplications.slice(0, 4),
  });
  if (!parsed.success) return null;
  return { analysis: parsed.data, removedClaims: removed };
}
