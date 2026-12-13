/**
 * Made-up figures are the easiest way for AI text to invent experience: "for 3 years", "raised sales by 40%",
 * "served 200 customers". A figure may appear in text about the person only if the person gave it to us.
 * Sentences with any other figure are dropped; the rest of the text is kept.
 */

const FIGURE = /\d+(?:[.,]\d+)*/g;
/** Counts of SkillBridge's own results ("we found 4 skills") are not claims about the person. */
const OWN_RESULT_COUNT = /\b\d+\s+(?:[a-z-]+\s+)?(?:skills?|strengths?|directions?|career paths?)\b/gi;
const norm = (f: string) => f.replace(/,(?=\d{3}\b)/g, "").replace(/\.0+$/, "");

/** Every figure in some text, normalised ("1,200" and "1200" match). */
export function figuresIn(text: string): string[] {
  return (text.replace(OWN_RESULT_COUNT, " ").match(FIGURE) ?? []).map(norm);
}

/** The figures the person actually gave us, from any of their own text or data. */
export function knownFigures(...texts: string[]): Set<string> {
  return new Set(texts.flatMap(figuresIn));
}

const sentences = (text: string) => text.split(/(?<=[.!?])\s+/).filter((s) => s.trim());

/** Keep only sentences whose figures all appear in what the person gave us. */
export function dropUnsupportedFigures(text: string, known: Set<string>): { text: string; removed: number } {
  let removed = 0;
  const kept = sentences(text).filter((s) => {
    const ok = figuresIn(s).every((f) => known.has(f));
    if (!ok) removed++;
    return ok;
  });
  return { text: kept.join(" ").trim(), removed };
}
