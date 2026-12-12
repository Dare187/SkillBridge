import type { ModelSkillAnalysis } from "./schema";
import type { EvidenceSource } from "./sources";

/**
 * Demo mode (no AI key configured): a simple keyword-based analysis of the person's own words.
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
  { name: "Software development", category: "Technical and digital", pattern: /\b(repository|javascript|typescript|python|react|html|css|java|commits?)\b/i, explanation: "You've built software projects, which is the core of developer roles." },
  { name: "Video production", category: "Creative", pattern: /\b(video|vlog|tutorial|episode|youtube)\b/i, explanation: "You've made videos, which builds planning, filming and editing skills." },
  { name: "Social media marketing", category: "Creative", pattern: /\b(instagram|tiktok|facebook|social media|posts?|followers|ads)\b/i, explanation: "You've worked with social media pages, the core of digital marketing roles." },
  { name: "Community service", category: "Interpersonal", pattern: /\b(volunteer\w*|charity|ngo|church|mosque|community)\b/i, explanation: "You've given time to your community, which shows reliability and teamwork." },
  { name: "Written and spoken communication", category: "Communication", pattern: /\b(writ\w*|wrote|debat\w*|present\w*|speak\w*|announce\w*)\b/i, explanation: "You've communicated to an audience, which most roles rely on." },
];

function sentenceContaining(text: string, pattern: RegExp): string | null {
  const sentences = text.split(/(?<=[.!?])\s+|\s+—\s+/);
  const hit = sentences.find((s) => pattern.test(s));
  if (!hit) return null;
  const words = hit.trim().split(/\s+/);
  return words.slice(0, 25).join(" ").replace(/[.,;:]$/, "");
}

export function buildDemoAnalysis(sources: EvidenceSource[]): ModelSkillAnalysis {
  const textual = sources.filter((s) => s.kind !== "image" && s.kind !== "link");
  const nextStep = (demonstrated: boolean) =>
    demonstrated
      ? "Add a short story or file showing a result you're proud of, so others can see this skill clearly."
      : "Do one small piece of work that shows this skill and upload it as proof.";
  const skills: ModelSkillAnalysis["skills"] = [];

  for (const rule of rules) {
    const evidence = textual
      .map((s) => ({ sourceId: s.id, concrete: s.concrete, quote: sentenceContaining(s.text, rule.pattern) }))
      .filter((e): e is { sourceId: string; concrete: boolean; quote: string } => !!e.quote)
      .sort((a, b) => Number(b.concrete) - Number(a.concrete))
      .slice(0, 3);
    if (!evidence.length) continue;
    const demonstrated = evidence.some((e) => e.concrete);
    skills.push({
      name: rule.name,
      category: rule.category,
      type: demonstrated ? "demonstrated" : "self-reported",
      explanation: rule.explanation,
      confidence: evidence.length >= 2 ? "high" : "medium",
      evidence: evidence.map(({ sourceId, quote }) => ({ sourceId, quote })),
      nextStep: nextStep(demonstrated),
    });
  }

  const hasStory = sources.some((s) => s.concrete);
  return {
    summary: skills.length
      ? `This is a demo analysis based on keywords in what you shared. It found ${skills.length} skill${skills.length === 1 ? "" : "s"} with supporting evidence. The full AI analysis will give richer, more specific results.`
      : "This demo analysis couldn't match any skills from keywords alone. The full AI analysis reads what you shared in more depth.",
    skills,
    moreInfoRequests: hasStory ? [] : ["Can you describe one piece of work you're proud of, what you did and who it was for?"],
  };
}
