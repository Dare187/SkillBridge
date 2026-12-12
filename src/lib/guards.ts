/**
 * Shared checks for AI-written text. Anything matching these is removed before it is shown.
 */

/** Statements that judge someone's ability (for example from their work preferences). */
export const CAPABILITY_JUDGEMENT =
  /\b(not suited|unsuited|ill[- ]suited|not cut out|can(?:no|')t (?:do|handle|work|cope|manage|succeed)|cannot (?:do|handle|work|cope|manage|succeed)|unable to|incapable|not capable|lacks? the ability|would struggle|struggle (?:with|to)|wouldn't be good|not good at|bad at|should avoid)\b/i;

/** Engagement numbers are never evidence of competence. */
export const ENGAGEMENT = /\b(followers|subscribers|likes|view counts?|github stars|engagement|went viral)\b/i;

/** Specific pay figures would be guesses, so they are not shown. */
export const MONEY = /(₦|\bNGN\b|\$\d|£\d|€\d|\bnaira\b|\bsalar(?:y|ies) (?:of|range)\b|\bearn(?:s|ing)? (?:up to|around|about)\b)/i;

/** Routes that aren't open to under-16s. */
export const ADULT_ROUTE = /\b(full[- ]time|apply for (?:a |an )?(?:job|role|position)|internships?|graduate (?:scheme|programme)|entry[- ]level (?:job|role)s?|job applications?)\b/i;

/** Promises and doom claims about careers: no guarantees, no "obsolete" (career engine rules). */
export const OVERCLAIM = /\b(obsolete|will (?:disappear|vanish|be replaced|be automated away|no longer exist)|replaced (?:entirely|completely) by ai|guarantee\w*|job security|definitely get (?:a|the) job|become an expert|expert in (?:just )?90 days)\b/i;

export const cleanText = (t: string) => t.replace(/\s+/g, " ").trim();
export const flaggedText = (t: string) => CAPABILITY_JUDGEMENT.test(t) || ENGAGEMENT.test(t) || MONEY.test(t);
