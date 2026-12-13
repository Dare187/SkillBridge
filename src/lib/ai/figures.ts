/**
 * Made-up figures are the easiest way for AI text to invent experience: "for 3 years", "raised sales by 40%",
 * "served 200 customers", "made 2 million naira". This module keeps figures about the person grounded in
 * what the person actually gave us.
 *
 * Two kinds of text are checked differently:
 * - "about" text describes the person (skill explanations, why a career fits, summaries). Every figure in it
 *   must come from the person, except plan durations ("2 hours a week", "week 3"), dates (2026) and counts
 *   of SkillBridge's own results ("we found 4 skills").
 * - "plan" text looks forward (roadmap tasks, project steps, next steps, career information). Targets and
 *   requirements such as "make 3 flyers" or "practise for 2 weeks" are fine there, but any sentence that
 *   makes a claim about the person's past or present ("you've served 200 customers", "with 3 years in
 *   retail") must only use figures the person gave.
 *
 * Unsupported sentences are dropped and the rest of the text is kept. Callers use a safe fallback when
 * nothing is left.
 */

export type FigureMode = "about" | "plan";

const UNITS: Record<string, number> = {
  two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12,
  thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19,
};
const TENS: Record<string, number> = { twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 };
const SCALE: Record<string, number> = { hundred: 100, thousand: 1_000, million: 1_000_000, billion: 1_000_000_000 };
const ONES = "one|" + Object.keys(UNITS).slice(0, 8).join("|");

/** Spell numbers as digits so "five years" and "5 years" are treated the same. "one" alone is too common to count. */
function wordsToDigits(text: string): string {
  return text
    .replace(new RegExp(`\\b(${Object.keys(TENS).join("|")})[- ](${ONES})\\b`, "gi"), (_, t: string, o: string) =>
      String(TENS[t.toLowerCase()] + (o.toLowerCase() === "one" ? 1 : UNITS[o.toLowerCase()])),
    )
    .replace(new RegExp(`\\b(${[...Object.keys(UNITS), ...Object.keys(TENS)].join("|")})\\b`, "gi"), (w: string) =>
      String(UNITS[w.toLowerCase()] ?? TENS[w.toLowerCase()]),
    )
    .replace(/\ba (hundred|thousand|million|billion)\b/gi, "1 $1");
}

/** One figure per number, with its scale and percent sign, so "2 million" is not the same as "2" and "40%" is not "40". */
const FIGURE =
  /(\d+(?:[.,]\d+)*)(?:\s*(%|percent\b|per cent\b)|\s*(hundred|thousand|million|billion)\b|(k)\b)?|\b(dozens|hundreds|thousands|millions|billions)\b/gi;

function tokens(text: string): string[] {
  const out: string[] = [];
  for (const m of text.matchAll(FIGURE)) {
    if (m[5]) {
      out.push(m[5].toLowerCase());
      continue;
    }
    let n = m[1].replace(/,(?=\d{3}\b)/g, "").replace(/\.0+$/, "");
    const scale = m[3] ? SCALE[m[3].toLowerCase()] : m[4] ? 1_000 : 1;
    if (scale > 1 && !Number.isNaN(Number(n))) n = String(Math.round(Number(n) * scale));
    out.push(m[2] ? `${n}%` : n);
  }
  return out;
}

/** Counts of SkillBridge's own results ("we found 4 skills", "your top 3 paths"). Never claims about the person. */
const OWN_RESULT_COUNT =
  /\b\d+\s+(?:(?:new|key|main|top|core|possible|suggested|recommended|transferable|confirmed|hidden|demonstrated|self-reported|inferred|related|more|other|different|matching)\s+)?(?:skills?|strengths?|directions?|career paths?|paths?|options?)\b|\btop \d+\b(?!\s*(?:%|per))/gi;
/** Plan quantities, dates and counts that describe the plan, not the person. Allowed outside claims. */
const PLAN_FIGURE =
  /\b\d+(?:\.\d+)?(?:\s*(?:-|–|to)\s*\d+(?:\.\d+)?)?[\s-]*(?:minutes?|mins?|hours?|hrs?|days?|weeks?|months?)\b|\b(?:week|day|step|phase|month|days)\s+\d+(?:\s*(?:-|–|to)\s*\d+)?\b|\b(?:19|20)\d{2}\b|\b\d+\s+(?:(?:short|small|simple|practical|starter|stretch|weekly)\s+)?(?:tasks?|projects?|steps?|phases?|deliverables?|milestones?)\b/gi;

/** A sentence that states something about the person's own past or present, which must be grounded. */
const PERSON_CLAIM = new RegExp(
  [
    String.raw`\byou(?:'ve|’ve| have| had)\b(?! to\b)`,
    String.raw`\byou(?:'re|’re| are) (?:already|currently|now)\b`,
    String.raw`\byou (?:sold|served|managed|ran|led|grew|increased|raised|boosted|doubled|tripled|earned|made|built|helped|taught|trained|mentored|completed|finished|worked|handled|organi[sz]ed|designed|created|delivered|reached|gained|won|achieved|coordinated|supervised|hired|saved|cut|reduced|generated|produced|wrote|edited|posted|published|launched|started|founded|volunteered|attended|studied|graduated|attracted|secured|closed|processed|fixed|repaired|cooked|catered|hosted|planned)\b`,
    String.raw`\byour (?:\w+ )?(?:experience|track record|results?|achievements?|revenue|income|profits?|turnover|sales figures?|customer base|client base)\b`,
    String.raw`\b\d+\+?\s*years?(?:'|’)?\s+(?:of\s+)?(?:\w+\s+)?experience\b`,
    String.raw`\b(?:with|after|having|over)\s+(?:over |more than |about |around |nearly |almost |some )?\d+\+?\s*(?:years?|months?)\b`,
    String.raw`\b(?:for|over|in) the (?:past|last)\b`,
    String.raw`\bsince \d{4}\b`,
    String.raw`\byou(?:'ve|’ve| have)? already\b`,
  ].join("|"),
  "i",
);

/** The figures in some text that count as statements of fact, for the given kind of text. */
function figuresToCheck(sentence: string, mode: FigureMode): string[] {
  const text = wordsToDigits(sentence).replace(OWN_RESULT_COUNT, " ");
  const claim = PERSON_CLAIM.test(text);
  if (mode === "plan" && !claim) return [];
  return tokens(claim ? text : text.replace(PLAN_FIGURE, " "));
}

/** Every figure in some text, normalised ("1,200" and "1200" match; "five" and "5" match). */
export function figuresIn(text: string): string[] {
  return tokens(wordsToDigits(text).replace(OWN_RESULT_COUNT, " "));
}

/** The figures the person actually gave us, from any of their own text. Percent figures also count as plain numbers. */
export function knownFigures(...texts: string[]): Set<string> {
  const known = new Set<string>();
  for (const t of tokens(wordsToDigits(texts.join(" \n ")))) {
    known.add(t);
    if (t.endsWith("%")) known.add(t.slice(0, -1));
  }
  return known;
}

const sentences = (text: string) => text.split(/(?<=[.!?])\s+/).filter((s) => s.trim());

/**
 * Keep only sentences whose figures are grounded in what the person gave us (see the module notes for
 * "about" and "plan" text). Returns the kept text and how many sentences were removed.
 */
export function dropUnsupportedFigures(text: string, known: Set<string>, mode: FigureMode = "about"): { text: string; removed: number } {
  let removed = 0;
  const kept = sentences(text).filter((s) => {
    const ok = figuresToCheck(s, mode).every((f) => known.has(f));
    if (!ok) removed++;
    return ok;
  });
  return { text: kept.join(" ").trim(), removed };
}

/**
 * A checker bound to the person's figures that counts what it removes. Text matching `rejectedBy` (a
 * validator's existing rules, such as engagement numbers or ability judgements) is returned untouched,
 * so that rule still sees it and removes the whole item as before, rather than a fallback hiding it.
 */
export function figureGuard(known: Set<string>, rejectedBy: (text: string) => boolean = () => false) {
  let removed = 0;
  const check = (text: string, mode: FigureMode = "about") => {
    if (rejectedBy(text)) return text;
    const out = dropUnsupportedFigures(text, known, mode);
    removed += out.removed;
    return out.text;
  };
  return {
    about: (text: string) => check(text, "about"),
    plan: (text: string) => check(text, "plan"),
    /** Whether a short label (a skill or path name) is free of unsupported figures. Doesn't count removals. */
    ok: (text: string, mode: FigureMode = "about") => dropUnsupportedFigures(text, known, mode).removed === 0,
    /** Plan text in a list: an item that loses everything is dropped. */
    planList: (items: string[]) => items.map((t) => check(t, "plan")).filter((t) => t.length > 0),
    get removed() {
      return removed;
    },
  };
}

/** Stating that work preferences are a scientific or validated personality result is never accurate. */
export const SCIENTIFIC_CLAIM =
  /\b(scientifically (?:proven|validated|shown)|clinically|psychometric(?:ally)?|validated (?:personality )?(?:test|assessment|measure)|personality test (?:shows|proves|results?)|proven personality|accurate(?:ly)? measures? your personality)\b/i;
