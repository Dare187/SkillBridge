import { experienceSections } from "@/lib/experience/sections";
import type { Experience } from "@/lib/experience/schema";
import { skillAnalysisSchema, type ModelSkillAnalysis, type SkillAnalysis } from "./schema";

export type SourceEntry = { id: string; section: string; title: string; text: string };

/** Flatten the experience into the entries the model is allowed to cite. */
export function sourceEntries(experience: Experience): SourceEntry[] {
  const entries: SourceEntry[] = [];
  for (const section of experienceSections) {
    for (const e of experience[section.key]) {
      const text = [e.title, e.organisation, e.period, e.description].filter(Boolean).join(" — ");
      entries.push({ id: e.id, section: section.title, title: e.title, text });
    }
  }
  // Career interests are context, not evidence of ability, so they can't be cited.
  return entries;
}

const normalise = (s: string) =>
  s
    .toLowerCase()
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[–—]/g, "-")
    .replace(/[^\p{L}\p{N}'"-]+/gu, " ")
    .trim();

/** A quote counts as evidence only if it appears in the cited entry (ignoring case, punctuation and an ellipsis). */
export function quoteAppearsIn(quote: string, text: string): boolean {
  const haystack = normalise(text);
  const parts = quote
    .split(/\.\.\.|…/)
    .map(normalise)
    .filter((p) => p.length > 0);
  return parts.length > 0 && parts.every((p) => p.length >= 3 && haystack.includes(p));
}

/**
 * Apply SkillBridge's rules to a model response before anything is shown:
 * - every piece of evidence must cite a real entry and quote text that is actually in it
 * - skills without valid evidence are removed (we never show unsupported claims)
 * - "high" confidence needs at least two separate pieces of evidence
 * - duplicates are merged by name
 * Returns null if nothing trustworthy remains.
 */
export function validateSkillAnalysis(
  raw: ModelSkillAnalysis,
  experience: Experience,
): { analysis: SkillAnalysis; removedClaims: number } | null {
  const entries = new Map(sourceEntries(experience).map((e) => [e.id, e]));
  let removed = 0;
  const seen = new Set<string>();
  const skills: SkillAnalysis["skills"] = [];

  for (const skill of raw.skills) {
    const name = skill.name.trim().slice(0, 60);
    const key = name.toLowerCase();
    if (name.length < 2 || seen.has(key)) {
      removed++;
      continue;
    }

    const evidence: SkillAnalysis["skills"][number]["evidence"] = [];
    for (const ev of skill.evidence) {
      const entry = entries.get(ev.entryId);
      const quote = ev.quote.trim();
      if (!entry || quote.length < 3 || quote.length > 400 || !quoteAppearsIn(quote, entry.text)) {
        removed++;
        continue;
      }
      if (evidence.length < 3) evidence.push({ entryId: entry.id, entryTitle: entry.title, section: entry.section, quote });
    }

    if (evidence.length === 0) {
      removed++;
      continue;
    }

    seen.add(key);
    const confidence = skill.confidence === "high" && evidence.length < 2 ? "medium" : skill.confidence;
    skills.push({
      name,
      category: skill.category,
      explanation: skill.explanation.trim().slice(0, 500),
      confidence,
      evidence,
    });
  }

  const parsed = skillAnalysisSchema.safeParse({ summary: raw.summary.trim().slice(0, 800), skills: skills.slice(0, 15) });
  if (!parsed.success) return null;
  return { analysis: parsed.data, removedClaims: removed };
}
