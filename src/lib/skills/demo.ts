import type { Experience } from "@/lib/experience/schema";
import type { ModelSkillAnalysis } from "./schema";
import { sourceEntries } from "./validate";

/**
 * Demo mode (no AI key configured): a simple keyword-based analysis of the person's own text.
 * It is far less capable than the AI analysis and is always labelled as a demo in the UI.
 * Its output goes through the same validation as AI output.
 */
const rules: Array<{ name: string; category: ModelSkillAnalysis["skills"][number]["category"]; pattern: RegExp; explanation: string }> = [
  { name: "Customer service", category: "Interpersonal", pattern: /\b(customer|client|served|serving|buyer)s?\b/i, explanation: "You've dealt directly with customers, which is central to most front-line and service roles." },
  { name: "Sales and cash handling", category: "Business and commercial", pattern: /\b(sales?|sold|selling|takings|cash|payments?|profit)\b/i, explanation: "You've handled sales and money, showing commercial awareness and trustworthiness." },
  { name: "Inventory management", category: "Organisation and planning", pattern: /\b(stock|inventory|restock\w*|reorder\w*|supplies)\b/i, explanation: "You've kept track of stock and resupply, a core operations and logistics skill." },
  { name: "Record keeping", category: "Analytical and problem-solving", pattern: /\b(records?|recorded|notebook|tracked|tracking|spreadsheet|excel|ledger|minutes)\b/i, explanation: "You've kept written records, the basis of data entry, admin and analysis work." },
  { name: "Event planning", category: "Organisation and planning", pattern: /\b(organi[sz]\w*|events?|planned|planning|schedul\w*|coordinat\w*)\b/i, explanation: "You've organised activities and people, a skill used in operations and project roles." },
  { name: "Teaching and coaching", category: "Communication", pattern: /\b(teach\w*|taught|tutor\w*|train\w*|coach\w*|mentor\w*)\b/i, explanation: "You've helped others learn, which builds clear explanation and patience." },
  { name: "Leadership", category: "Leadership", pattern: /\b(led|lead\w*|captain|secretary|president|head|managed|in charge)\b/i, explanation: "You've taken responsibility for a group or activity, showing initiative and ownership." },
  { name: "Research and analysis", category: "Analytical and problem-solving", pattern: /\b(research\w*|analy[sz]\w*|data|survey\w*|investigat\w*)\b/i, explanation: "You've gathered and made sense of information, a foundation for analytical roles." },
  { name: "Creative content production", category: "Creative", pattern: /\b(design\w*|edit\w*|video|draw\w*|photo\w*|content|graphics?)\b/i, explanation: "You've created content or designs, showing creative and production skills." },
  { name: "Technical troubleshooting", category: "Technical and digital", pattern: /\b(fix\w*|repair\w*|install\w*|code|coding|website|software|phones?|computers?)\b/i, explanation: "You've solved technical problems, a skill valued in support and technical roles." },
  { name: "Written and spoken communication", category: "Communication", pattern: /\b(writ\w*|wrote|debat\w*|present\w*|speak\w*|announce\w*)\b/i, explanation: "You've communicated to an audience, which most roles rely on." },
];

function sentenceContaining(text: string, pattern: RegExp): string | null {
  const sentences = text.split(/(?<=[.!?])\s+|\s+—\s+/);
  const hit = sentences.find((s) => pattern.test(s));
  if (!hit) return null;
  const words = hit.trim().split(/\s+/);
  return words.slice(0, 25).join(" ").replace(/[.,;:]$/, "");
}

export function buildDemoAnalysis(experience: Experience): ModelSkillAnalysis {
  const entries = sourceEntries(experience);
  const skills: ModelSkillAnalysis["skills"] = [];

  for (const rule of rules) {
    const evidence = entries
      .map((e) => ({ entryId: e.id, quote: sentenceContaining(e.text, rule.pattern) }))
      .filter((e): e is { entryId: string; quote: string } => !!e.quote)
      .slice(0, 3);
    if (!evidence.length) continue;
    skills.push({
      name: rule.name,
      category: rule.category,
      explanation: rule.explanation,
      confidence: evidence.length >= 2 ? "high" : "medium",
      evidence,
    });
  }

  return {
    summary: skills.length
      ? `This is a demo analysis based on keywords in your story. It found ${skills.length} skill${skills.length === 1 ? "" : "s"} with supporting evidence. The full AI analysis will give richer, more specific results.`
      : "This demo analysis couldn't match any skills from keywords alone. The full AI analysis reads your story in more depth.",
    skills,
  };
}
