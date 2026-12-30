import { doneSentences, NAMED_FROM_WORDS, nameFromSentence, ownWordsRules } from "./own-words";
import type { ModelSkillAnalysis } from "./schema";
import type { EvidenceSource } from "./sources";

/**
 * Demo mode (no AI key configured): a simple keyword-based analysis of the person's own words.
 * It is far less capable than the AI analysis and is always labelled as a demo in the UI.
 * Its output goes through the same validation as AI output.
 */
const rules: Array<{ name: string; category: ModelSkillAnalysis["skills"][number]["category"]; pattern: RegExp; explanation: string }> = [
  { name: "Customer service", category: "Communication and interpersonal", pattern: /\b(customer|client|served|serving|buyer)s?\b/i, explanation: "You've dealt directly with customers, which is central to most front-line and service roles." },
  { name: "Sales and cash handling", category: "Commercial and entrepreneurial", pattern: /\b(sales?|sold|selling|takings|cash|payments?|profit)\b/i, explanation: "You've handled sales and money, showing commercial awareness and trustworthiness." },
  { name: "Bookkeeping and budgeting", category: "Commercial and entrepreneurial", pattern: /\b(accounts|bookkeep\w*|budget\w*|setting prices|pricing|expenses)\b/i, explanation: "You've kept track of money coming in and going out, the base of bookkeeping and running a business." },
  { name: "Marketing", category: "Commercial and entrepreneurial", pattern: /\b(marketing|finding customers|publicity|promot\w*|advertis\w*)\b/i, explanation: "You've found ways to reach customers, a skill used in marketing, sales and business roles." },
  { name: "Teamwork", category: "Communication and interpersonal", pattern: /\b(group projects?|teamwork|team members?|study group|worked with others)\b/i, explanation: "You've worked with others towards a shared result, which every workplace relies on." },
  { name: "Inventory management", category: "Operational and organisational", pattern: /\b(stock|inventory|restock\w*|reorder\w*|supplies)\b/i, explanation: "You've kept track of stock and resupply, a core operations and logistics skill." },
  { name: "Record keeping", category: "Analytical and cognitive", pattern: /\b(records?|keep\w* track|recorded|notebook|tracked|tracking|spreadsheet|excel|ledger|minutes)\b/i, explanation: "You've kept written records, the basis of data entry, admin and analysis work." },
  { name: "Event planning", category: "Operational and organisational", pattern: /\b(organi[sz]\w*|events?|planned|planning|schedul\w*|coordinat\w*)\b/i, explanation: "You've organised activities and people, a skill used in operations and project roles." },
  { name: "Teaching and coaching", category: "Communication and interpersonal", pattern: /\b(teach\w*|taught(?!\s+me\b)|tutor\w*|trained (?:people|others|new|staff|students)|coach\w*|mentor\w*)\b/i, explanation: "You've helped others learn, which builds clear explanation and patience." },
  { name: "Graphic design", category: "Creative", pattern: /\b(design\w*|flyers?|posters?|logos?|graphics?|canva|photoshop|figma|illustrator)\b/i, explanation: "You've made visual materials such as flyers or graphics, which businesses and organisations need to communicate." },
  { name: "Customer relationship management", category: "Commercial and entrepreneurial", pattern: /\b(enquir\w*|inquir\w*|follow(?:ed|ing)? up|regular customers|repeat customers|relationships?|orders?)\b/i, explanation: "You've handled customer questions and orders, which is how businesses keep customers coming back." },
  { name: "Problem-solving", category: "Analytical and cognitive", pattern: /\b(problems?|solv\w*|improv\w*|faster or cheaper|sort out)\b/i, explanation: "You've worked out practical fixes to real problems, which every workplace values." },
  { name: "Leadership", category: "Leadership and management", pattern: /\b(led|lead\w*|captain|prefect|governor|class rep\w*|secretary|president|head|in charge|coordinat\w* (?:volunteers|people|a team|the team)|managed (?:a |the )?(?:team|group|people|volunteers|staff))\b/i, explanation: "You've taken responsibility for a group or activity, showing initiative and ownership." },
  { name: "Research and analysis", category: "Analytical and cognitive", pattern: /\b(research\w*|analy[sz]\w*|data|survey\w*|investigat\w*)\b/i, explanation: "You've gathered and made sense of information, a foundation for analytical roles." },
  { name: "Creative content production", category: "Creative", pattern: /\b(edit\w*|video|(?<!engineering |technical )draw\w*|photo\w*|content)\b/i, explanation: "You've created content or designs, showing creative and production skills." },
  { name: "Technical troubleshooting", category: "Technical", pattern: /\b(fix\w*|repair\w*|install\w*|code|coding|website|software|troubleshoot\w*)\b/i, explanation: "You've solved technical problems, a skill valued in support and technical roles." },
  { name: "Software development", category: "Technical", pattern: /\b(repository|javascript|typescript|python|react|html|css|java|commits?)\b/i, explanation: "You've built software projects, which is the core of developer roles." },
  { name: "Video production", category: "Creative", pattern: /\b(video|vlog|tutorial|episode|youtube)\b/i, explanation: "You've made videos, which builds planning, filming and editing skills." },
  { name: "Social media marketing", category: "Digital and technology", pattern: /\b(instagram|tiktok|facebook|social media|posts?|followers|ads)\b/i, explanation: "You've worked with social media pages, the core of digital marketing roles." },
  { name: "Community service", category: "Communication and interpersonal", pattern: /\b(volunteer\w*|charity|ngo|church|mosque|community)\b/i, explanation: "You've given time to your community, which shows reliability and teamwork." },
  { name: "Organisation", category: "Operational and organisational", pattern: /\b(arrang\w*|sort\w*|tid(?:y|ied|ying)|display\w*|shel(?:f|ves))\b/i, explanation: "You've kept things arranged and in order, which is the base of good organisation in any workplace." },
  { name: "Written and spoken communication", category: "Communication and interpersonal", pattern: /\b(writ\w*|wrote|debat\w*|present\w*|speak\w*|announce\w*|attend\w* to|talk\w* (?:to|with)|explain\w*|answer\w* (?:customer|question|enquir)\w*|enquir\w*|repl\w* to)\b/i, explanation: "You've communicated to an audience, which most roles rely on." },
];

/** Everyday skills people often have without naming them. */
const softCategories = new Set<string>(["Communication and interpersonal", "Operational and organisational", "Analytical and cognitive", "Leadership and management"]);

/** Skills used in many kinds of work, and where. */
const transferableTo: Record<string, string> = {
  "Communication and interpersonal": "almost any job, from customer service and teaching to office and team work",
  "Operational and organisational": "office admin, operations, logistics and events",
  "Analytical and cognitive": "admin, finance, data and technical roles",
  "Leadership and management": "team roles, community programmes and running a business",
  "Commercial and entrepreneurial": "sales, retail, marketing and running your own business",
};

const developOptions: Array<{ name: string; reason: string; ifMissing: string }> = [
  { name: "Basic digital skills", reason: "Using spreadsheets, email and online tools opens up most office and business roles.", ifMissing: "Digital and technology" },
  { name: "Written communication", reason: "Clear messages and short reports help you get hired and trusted with more.", ifMissing: "Communication and interpersonal" },
  { name: "Planning and time management", reason: "Planning your work and meeting deadlines matters in every job.", ifMissing: "Operational and organisational" },
  { name: "Working with numbers", reason: "Simple budgeting and tracking figures are useful in business, admin and finance roles.", ifMissing: "Analytical and cognitive" },
];

const applications: Record<string, { title: string; explanation: string }> = {
  "Commercial and entrepreneurial": { title: "Retail and sales", explanation: "Your selling experience applies to shop, market and sales roles, or growing a business of your own." },
  "Operational and organisational": { title: "Admin and operations", explanation: "Keeping things in order is what office admin, stock control and logistics roles need." },
  "Analytical and cognitive": { title: "Bookkeeping and records", explanation: "Keeping records is a first step towards bookkeeping, data entry and admin." },
  "Communication and interpersonal": { title: "Customer service and communication", explanation: "Dealing with people and explaining things clearly is used in support, teaching and front-desk roles." },
  Creative: { title: "Content and design", explanation: "Making content applies to social media, design and marketing work." },
  "Digital and technology": { title: "Digital work", explanation: "Digital skills apply to social media, online sales and office roles." },
  Technical: { title: "Tech and support", explanation: "Technical skills apply to IT support, repair, web and software roles." },
  "Leadership and management": { title: "Leading teams and projects", explanation: "Taking charge applies to supervising, coordinating projects and community work." },
};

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

  // What people typed themselves: specific skills come from here and are listed before the general ones.
  const typed = textual.filter((s) => s.kind === "note" || s.kind === "entry" || s.kind === "document");
  type Rule = Pick<ModelSkillAnalysis["skills"][number], "name" | "category" | "explanation"> & { find: (s: EvidenceSource) => string | null; from: EvidenceSource[] };
  const inOwnWords = (s: EvidenceSource, pattern: RegExp) => {
    const hit = doneSentences(s.text).find((t) => pattern.test(t));
    return hit ? sentenceContaining(hit, pattern) : null;
  };
  const known: Rule[] = [
    ...ownWordsRules.map((r) => ({ ...r, from: typed, find: (s: EvidenceSource) => inOwnWords(s, r.pattern) })),
    // A typed sentence like "I can't fix phones" isn't a skill either; ticked answers are always things they did.
    ...rules.map((r) => ({ ...r, from: textual, find: (s: EvidenceSource) => (s.kind === "note" ? inOwnWords(s, r.pattern) : sentenceContaining(s.text, r.pattern)) })),
  ];
  // Typed notes that no rule knows: name the skill from the sentence when it's plain enough, otherwise ask about it.
  const unmatched = typed
    .filter((s) => s.kind === "note")
    .flatMap((s) => doneSentences(s.text).filter((t) => t.length > 5 && ![...ownWordsRules, ...rules].some((r) => r.pattern.test(t))).map((sentence) => ({ s, sentence, name: nameFromSentence(sentence) })));
  const named: Rule[] = unmatched.flatMap(({ s, sentence, name }) =>
    name ? [{ name, category: "Operational and organisational" as const, explanation: NAMED_FROM_WORDS, from: [s], find: () => sentence.split(/\s+/).slice(0, 25).join(" ").replace(/[.,;:]$/, "") }] : [],
  );
  const askAbout = unmatched.filter((u) => !u.name && u.sentence.length <= 110).map((u) => `You wrote “${u.sentence.replace(/[.!?;]+$/, "")}”. What did you do, and who was it for?`);

  for (const rule of [...known.slice(0, ownWordsRules.length), ...named, ...known.slice(ownWordsRules.length)]) {
    const evidence = rule.from
      .map((s) => ({ sourceId: s.id, concrete: s.concrete, quote: rule.find(s) }))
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
      // Demo rules only see short descriptions, so they never claim more than intermediate.
      level: demonstrated && evidence.length >= 2 ? "intermediate" : "beginner",
      // Written stories describe doing the work; repeated use needs more than one separate source.
      application: demonstrated ? (new Set(evidence.map((e) => e.sourceId)).size >= 2 ? "repeated" : "independent") : "assisted",
      evidence: evidence.map(({ sourceId, quote }) => ({ sourceId, quote })),
      nextStep: nextStep(demonstrated),
      // A skill is "hidden" when the person never named it: we found it in what they described.
      hidden: softCategories.has(rule.category) && !evidence.some((e) => e.quote.toLowerCase().includes(rule.name.toLowerCase().split(" ")[0])),
      transferable: rule.category in transferableTo,
      transferableTo: transferableTo[rule.category] ?? "",
    });
  }

  const hasStory = sources.some((s) => s.concrete);
  const categories = new Set<string>(skills.map((s) => s.category));
  const skillsToDevelop = developOptions.filter((g) => !categories.has(g.ifMissing)).slice(0, 3).map(({ name, reason }) => ({ name, reason }));
  const careerApplications = [...categories]
    .map((c) => applications[c])
    .filter(Boolean)
    .slice(0, 3);
  return {
    summary: skills.length
      ? `This is a demo analysis based on keywords in what you shared. It found ${skills.length} skill${skills.length === 1 ? "" : "s"} with supporting evidence. The full AI analysis will give richer, more specific results.`
      : "This demo analysis couldn't match any skills from keywords alone. The full AI analysis reads what you shared in more depth.",
    skills,
    moreInfoRequests: [...askAbout.slice(0, 2), ...(hasStory ? [] : ["Can you describe one piece of work you're proud of, what you did and who it was for?"])],
    skillsToDevelop,
    careerApplications,
  };
}
