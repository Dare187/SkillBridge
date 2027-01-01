import type { ModelSkillAnalysis } from "./schema";

/**
 * Specific skills found in what people type themselves, when no AI key is connected. The general rules in demo.ts
 * only know skills like "customer service", so "I bake cakes" used to find nothing.
 */
export type OwnWordsRule = {
  name: string;
  category: ModelSkillAnalysis["skills"][number]["category"];
  pattern: RegExp;
  explanation: string;
  /** A craft or service people can sell. It never counts as, say, "content creation" when suggesting careers. */
  trade?: true;
};

export const ownWordsRules: OwnWordsRule[] = [
  // Making and services
  { name: "Baking", category: "Creative", trade: true, pattern: /\b(bak(?:e|es|ed|ing|er|ery)|cakes?|pastr(?:y|ies)|small chops)\b/i, explanation: "You bake, which takes careful measuring, timing and an eye for how food looks." },
  { name: "Cooking and catering", category: "Creative", trade: true, pattern: /\b(cook(?:s|ed|ing)?|cater(?:s|ed|ing|er)?|chef|meals?|jollof|food (?:business|vendor))\b/i, explanation: "You prepare food for people, which takes planning, hygiene and good timing." },
  { name: "Tailoring and fashion design", category: "Creative", trade: true, pattern: /\b(sew(?:s|ed|ing|n)?|tailor(?:s|ing)?|seamstress|fashion design\w*|dressmak\w*|make clothes|ankara|knit\w*|crochet\w*)\b/i, explanation: "You make or alter clothes, which takes measuring, precision and a sense of style." },
  { name: "Hairdressing", category: "Creative", trade: true, pattern: /\b(braid(?:s|ed|ing)?|hair ?(?:dress\w*|styl\w*|stylist)|(?:make|do|plait|fix|weave|making|doing|plaiting|fixing|weaving) (?:people'?s |ladies'? )?hair|wigs?|dreadlocks)\b/i, explanation: "You style hair, which takes patience, steady hands and listening to what a client wants." },
  { name: "Barbing", category: "Creative", trade: true, pattern: /\b(barb(?:er|ers|ing)|cut(?:ting)? (?:people'?s )?hair|haircuts?)\b/i, explanation: "You cut hair, which takes precision and looking after clients." },
  { name: "Makeup and beauty", category: "Creative", trade: true, pattern: /\b(make-?up|gele|nail(?:s| tech\w*)|lash(?:es)?|skincare|henna|facials?)\b/i, explanation: "You do beauty work, which takes a good eye, hygiene and care with clients." },
  { name: "Handmade crafts", category: "Creative", trade: true, pattern: /\b(beads?|bead(?:ing|ed|work)|jewel(?:le)?ry|soap ?making|make soap|candles?|hand ?made|craft(?:s|ing)?|shoe ?mak\w*|make (?:bags|shoes|sandals|slippers)|leather ?work|potter[ys]?|weav(?:e|ing) (?:baskets?|mats?))\b/i, explanation: "You make things by hand, which takes design sense, patience and attention to quality." },
  { name: "Decoration", category: "Creative", trade: true, pattern: /\b(decorat\w*|interior design\w*|balloons?|floral)\b/i, explanation: "You decorate spaces, which combines planning with a good sense of colour and layout." },
  { name: "Farming and animal care", category: "Operational and organisational", trade: true, pattern: /\b(farm(?:s|ed|ing|er)?|poultry|chickens?|goats?|fish ?(?:pond|farming)|catfish|crops?|garden(?:s|ing)?|livestock|snails?)\b/i, explanation: "You grow or raise things, which takes daily discipline, planning and close attention." },
  { name: "Driving and delivery", category: "Operational and organisational", trade: true, pattern: /\b(driv(?:e|es|er|ing)|bolt|uber|dispatch rid\w*|deliver(?:y|ies)|deliver(?:ing|ed)? (?:food|goods|items|packages|orders|parcels)|keke|okada)\b/i, explanation: "You move people or goods, which takes safety, route planning and good timekeeping." },
  { name: "Mobile money and POS services", category: "Commercial and entrepreneurial", pattern: /\b(pos|mobile money|agent banking|opay|palmpay|moniepoint)\b/i, explanation: "You handle people's payments, which takes accuracy, honesty and care with money." },
  { name: "Electrical and solar installation", category: "Technical", trade: true, pattern: /\b(solar|inverters?|electrical (?:work|wiring|install\w*)|wiring|electrician|cctv)\b/i, explanation: "You work with electrical systems, which takes technical knowledge and careful safety habits." },
  { name: "Phone and computer repair", category: "Technical", trade: true, pattern: /\b((?:fix|repair|fixing|repairing|fixed|repaired)\w* (?:\w+ ){0,2}(?:phones?|laptops?|computers?|screens?)|(?:phone|laptop|computer) (?:repairs?|repairing|engineer\w*))\b/i, explanation: "You find and fix faults in devices, which takes patience and step-by-step testing." },
  { name: "Building and carpentry", category: "Technical", trade: true, pattern: /\b(carpent(?:er|ry)|furniture|wood ?work\w*|weld(?:er|ing)|plumb(?:er|ing)|brick ?lay\w*|tiling|pop ceiling|house painting|mechanic)\b/i, explanation: "You build or fix things by hand, which takes measuring, planning and safe working." },
  { name: "Cleaning and laundry", category: "Operational and organisational", trade: true, pattern: /\b(clean(?:s|ed|ing|er) (?:\w+ ){0,2}(?:houses?|homes?|offices?|compounds?|shoes|cars)|laundry|dry ?clean\w*|wash(?:es|ed|ing)? (?:\w+ )?(?:clothes|cars)|car ?wash)\b/i, explanation: "You keep things clean and cared for, which takes reliability and attention to detail." },
  { name: "Shop and market work", category: "Commercial and entrepreneurial", pattern: /\b((?:my|our|a|the|his|her|their) (?:\w+ ){0,2}(?:shop|store|market stall|kiosk|supermarket)|shop ?keep\w*|market (?:stall|trad\w*)|provision store)\b/i, explanation: "You've helped run a shop or stall, which covers customers, goods and money." },
  // Music and performing
  { name: "Music performance", category: "Creative", trade: true, pattern: /\b(keyboard(?:ist)?|piano|guitar|drum(?:s|mer|ming)?|saxophone|trumpet|violin|sing(?:s|er|ing)?|choir|rap(?:per|ping)?)\b/i, explanation: "You perform music, which takes regular practice, listening and confidence in front of people." },
  { name: "Music production", category: "Creative", trade: true, pattern: /\b(beats|music produc\w*|produce music|fl studio|sound engineer\w*|mixing (?:music|songs)|dj(?:ing)?)\b/i, explanation: "You make or mix music, which takes a trained ear and skill with audio tools." },
  { name: "Public speaking and hosting", category: "Communication and interpersonal", pattern: /\b(mc|hyp(?:e|ing) ?man|master of ceremon\w*|host(?:s|ed|ing)? (?:events?|shows?|parties|programmes?)|public speak\w*|preach\w*|anchor(?:ed|ing)?)\b/i, explanation: "You speak to a crowd and keep people engaged, which few people do with confidence." },
  { name: "Acting and dance", category: "Creative", trade: true, pattern: /\b(act(?:or|ress|ing)|drama|danc(?:e|es|er|ing)|choreograph\w*|comedy|skits?)\b/i, explanation: "You perform for an audience, which takes practice, confidence and expression." },
  // Computers and online work
  { name: "Backend development", category: "Technical", pattern: /\b(back-?end|apis?|node(?:\.?js)?|express(?:\.?js)|mongodb|postgres\w*|mysql|prisma|django|laravel|php|databases?)\b/i, explanation: "You build the part of an app that stores and handles its data." },
  { name: "Web development", category: "Technical", pattern: /\b(next\.?js|front-?end|html|css|web ?(?:sites?|dev\w*|apps?)|wordpress|tailwind)\b/i, explanation: "You build websites or web apps, a skill used in developer and freelance work." },
  { name: "Mobile app development", category: "Technical", pattern: /\b(flutter|react native|android (?:apps?|dev\w*)|ios apps?|mobile apps?|kotlin|swiftui)\b/i, explanation: "You build apps for phones, a skill used in developer roles." },
  { name: "Artificial intelligence tools", category: "Digital and technology", pattern: /\b(chatgpt|ai tools?|prompt engineering|machine learning|midjourney)\b/i, explanation: "You use or build with AI tools, which more and more jobs ask for." },
  { name: "Robotics and electronics", category: "Technical", trade: true, pattern: /\b(robot(?:s|ics)?|arduino|raspberry pi|circuits?|electronics|sensors?|drones?)\b/i, explanation: "You build electronic projects, which combines design, wiring and testing." },
  { name: "Typing and data entry", category: "Digital and technology", pattern: /\b(typ(?:e|ing) (?:\w+ ){0,2}(?:documents?|assignments?|letters?|work|projects?)|typist|data entry|cyber ?caf[eé]|business cent(?:re|er)|microsoft word|ms word)\b/i, explanation: "You prepare documents on a computer, which office and admin roles use daily." },
  { name: "Helping people use online services", category: "Digital and technology", pattern: /\b(jamb|waec|neco|nin|online (?:forms?|registrations?|applications?)|(?:fill|register) (?:\w+ ){0,3}(?:forms?|online))\b/i, explanation: "You guide people through online forms, which takes accuracy, patience and digital skills." },
  { name: "Photography", category: "Creative", pattern: /\b(photograph\w*|(?:take|taking|took|snap\w*|edit|editing) (?:\w+ ){0,2}(?:pictures?|photos?)|photoshoots?|lightroom)\b/i, explanation: "You take or edit pictures, which takes an eye for light, framing and detail." },
  { name: "Animation and 3D", category: "Creative", pattern: /\b(animat\w*|blender|3d|motion graphics?|cartoons?)\b/i, explanation: "You make moving or 3D images, a skill used in media, games and advertising." },
  { name: "Drawing and painting", category: "Creative", pattern: /\b((?:draw|drawing|sketch|sketching|paint|painting) (?!up)(?:\w+ ){0,2}(?:portraits?|pictures?|people|faces|characters?|art)|fine art|portraits?|i (?:draw|paint|sketch)|(?<!engineering |technical )drawing(?=[.!]?\s*$))\b/i, explanation: "You make art by hand, which builds observation, patience and your own style." },
  { name: "Creative writing", category: "Creative", pattern: /\b(poems?|poetry|poet|short stor(?:y|ies)|novels?|(?:film|movie|drama|play) scripts?|lyrics|spoken word|blog\w*)\b/i, explanation: "You write original work, which builds imagination and control of language." },
  { name: "Trading and market analysis", category: "Analytical and cognitive", pattern: /\b(crypto\w*|forex|trad(?:e|ing) (?:stocks?|shares|currenc\w*|bitcoin|options)|bitcoin|stock market)\b/i, explanation: "You follow markets and make decisions from data, which builds analysis and handling of risk." },
  { name: "Game development and design", category: "Technical", pattern: /\b(unity (?:engine|3d)|unreal engine|godot|roblox|(?:make|making|build|building|develop\w*|design\w*) (?:\w+ ){0,2}games?)\b/i, explanation: "You make games, which combines coding, design and testing." },
  // Study, care and sport
  { name: "Technical and engineering drawing", category: "Technical", trade: true, pattern: /\b(engineering drawings?|technical drawings?|autocad|solidworks|cad|draughting|drafting plans)\b/i, explanation: "You make accurate technical drawings, which engineering, building and product work rely on." },
  { name: "Laboratory and scientific work", category: "Analytical and cognitive", pattern: /\b(lab(?:s|oratory)?|experiments?|(?:chemistry|biology|microbiology|physics) (?:projects?|practicals?|research)|specimens?|adsorption)\b/i, explanation: "You do scientific work, which takes careful method, measuring and recording of results." },
  { name: "Caring for people", category: "Communication and interpersonal", pattern: /\b((?:care|caring|cared|look|looking|looked) (?:for|after) (?:\w+ ){0,2}(?:\w*children|kids|baby|babies|siblings?|brothers?|sisters?|grand\w+|mother|mum|father|dad|parents?|elderly|sick|patients?|people)|babysit\w*|nanny|childcare|care of (?:\w+ ){0,2}(?:\w*children|kids|siblings?|grand\w+|mother|mum|father|parents?|elderly|sick|patients?)|nurs(?:e|ing)|first aid)\b/i, explanation: "You look after people, which takes patience, responsibility and noticing what they need." },
  { name: "Sport and teamwork", category: "Communication and interpersonal", pattern: /\b(football\w*|basketball|volleyball|handball|athletics|athlete|sports?|taekwondo|karate|swim\w*|table tennis)\b/i, explanation: "You train and play sport, which builds discipline, teamwork and handling pressure." },
  { name: "Strategic thinking", category: "Analytical and cognitive", pattern: /\b(chess|scrabble|debate club|puzzles?|strategy games?)\b/i, explanation: "You think several moves ahead, which helps with planning and decisions." },
  { name: "Languages and translation", category: "Communication and interpersonal", pattern: /\b(translat\w*|interpret(?:er|ing)|sign language|speak (?:yoruba|igbo|hausa|french|spanish|arabic|pidgin|\w+ languages?))\b/i, explanation: "You work across languages, which helps in customer, community and media work." },
];

const trades = ownWordsRules.filter((r) => r.trade);

/** Marks skills named from the person's own sentence, so career rules treat them like a trade. */
export const NAMED_FROM_WORDS = "You told us you do this, so we named the skill from your own words. Edit the name if it isn't quite right.";

/** Skills to match to work by what they are, not by their broad category. */
export const isTradeSkill = (s: { name: string; explanation?: string }) =>
  trades.some((r) => r.name.toLowerCase() === s.name.toLowerCase() || r.pattern.test(s.name)) || s.explanation === NAMED_FROM_WORDS;

/** "I can't sew" and "I want to learn baking" aren't skills. */
const NOT_A_SKILL = /\b(?:can'?t|cannot|can not|don'?t|do not|didn'?t|never|haven'?t|have not|not (?:good|able)|no experience|want(?:ed)? to|hope to|would (?:like|love) to|wish|planning to|plan to|will learn|going to learn)\b/i;

/** The person's text in sentences, leaving out ones about things they can't do or haven't done yet. */
export const doneSentences = (text: string) =>
  text
    .replace(/[‘’]/g, "'")
    .split(/(?<=[.!?;])\s+|\n+|\s+—\s+|,?\s+but\s+/)
    .map((s) => s.trim())
    .filter((s) => s && !NOT_A_SKILL.test(s));

const NOT_AN_ACTIVITY = new Set("am was were is are have had has like liked love loved want wanted need went go attend attended live lived study studied feel think thought know knew just always usually sometimes also really used got get try tried did do done learnt learned help helped with my our people others him her them in on at".split(" "));
const STOP = /\s+(?:for|at|in|on|to|with|from|every|during|since|when|while|because|and|so|as|by|after|before|around|near|which|that)\s.*$/i;

function gerund(verb: string) {
  if (/ing$/.test(verb)) return verb;
  if (/ie$/.test(verb)) return `${verb.slice(0, -2)}ying`;
  if (/[^aeiou]e$/.test(verb)) return `${verb.slice(0, -1)}ing`;
  if (/^[^aeiou]*[aeiou][^aeiouwxy]$/.test(verb)) return `${verb}${verb.at(-1)}ing`;
  return `${verb}ing`;
}

/**
 * "I weave baskets for my neighbours" → "Weaving baskets". Only for plain present-tense sentences: anything
 * else returns null, and the person is asked about it instead of being shown an odd name.
 */
export function nameFromSentence(sentence: string): string | null {
  const plain = sentence.replace(/[.!?;,]+$/, "");
  // "I do laundry" names the thing itself.
  const thing = /^(?:i|we)\s+(?:also\s+)?do\s+(?!not\b|a lot|my|it|that|this|things?|stuff|nothing|something|help|well|some)(.+)$/i.exec(plain)?.[1].replace(STOP, "");
  if (thing && thing.length >= 3 && thing.length <= 50 && thing.split(/\s+/).length <= 3 && !/\d/.test(thing)) return thing[0].toUpperCase() + thing.slice(1);
  const m = /^(?:i|we)\s+(?:(?:can|also|usually|often|sometimes|know how to|learnt (?:how )?to|learned (?:how )?to|help(?: people| others)?(?: to)?)\s+)*([a-z]+)\s+(.+)$/i.exec(plain);
  if (!m) return null;
  const [verb, rest] = [m[1].toLowerCase(), m[2].replace(STOP, "").replace(/^(?:my|some|the|a|an|people'?s)\s+/i, "")];
  if (NOT_AN_ACTIVITY.has(verb) || /(?:ed|ly)$/.test(verb) || verb.length < 3) return null;
  const words = rest.split(/\s+/);
  if (words.length > 4 || rest.length < 3 || /\d/.test(rest) || /^(?:it|them|that|this|things?|stuff|nothing|something)\b/i.test(rest)) return null;
  const name = `${gerund(verb)} ${rest}`;
  return name.length > 50 ? null : name[0].toUpperCase() + name.slice(1);
}
