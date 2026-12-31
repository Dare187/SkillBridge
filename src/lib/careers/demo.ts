import type { careerInterestAreas } from "@/lib/experience/sections";
import type { DimensionKey } from "@/lib/preferences/questions";
import { dimensions } from "@/lib/preferences/questions";
import type { AgeBand } from "@/lib/about/schema";
import { isTradeSkill } from "@/lib/skills/own-words";
import type { CareersInput, ModelCareers } from "./schema";

/**
 * Demo mode (no AI key): rule-based career paths. Each role lists the skill categories it needs;
 * the person's skills fill some, the rest become gaps. Preferences only reorder roles their
 * skills support. Always labelled as a demo and checked by the same validation as AI output.
 */

type Area = (typeof careerInterestAreas)[number];
type GapType = ModelCareers["paths"][number]["gaps"][number]["type"];
type Requirement = { name: string; category: string; importance: "essential" | "helpful"; type: GapType; why: string; howToBuild: string };
type Role = { title: string; area: Area; summary: string; styles: DimensionKey[]; needs: Requirement[]; grow: Omit<Requirement, "category" | "importance" | "type"> };

const req = {
  customer: { type: "soft-skill", name: "Customer service", category: "Communication and interpersonal", importance: "essential", why: "Most of the day is spent helping people.", howToBuild: "Volunteer at a front desk, shop or church event where you deal with people." },
  communication: { type: "soft-skill", name: "Clear communication", category: "Communication and interpersonal", importance: "essential", why: "You'll explain things to customers and colleagues.", howToBuild: "Practise by writing short updates or explaining a topic to a friend." },
  digital: { type: "technical", name: "Basic digital skills", category: "Digital and technology", importance: "essential", why: "The work uses email, spreadsheets and online tools.", howToBuild: "Take a free online course in spreadsheets and email, and practise on a real task." },
  organisation: { type: "soft-skill", name: "Organisation", category: "Operational and organisational", importance: "essential", why: "You'll keep tasks, records and schedules in order.", howToBuild: "Plan and track a small event or a week of tasks with a simple checklist." },
  numbers: { type: "technical", name: "Working with numbers", category: "Analytical and cognitive", importance: "essential", why: "You'll track figures and check they add up.", howToBuild: "Keep a simple budget or sales record in a spreadsheet for a month." },
  selling: { type: "practical-experience", name: "Selling", category: "Commercial and entrepreneurial", importance: "essential", why: "The job is about finding and keeping customers.", howToBuild: "Sell a small product to friends or neighbours and note what works." },
  creative: { type: "practical-experience", name: "Content creation", category: "Creative", importance: "essential", why: "You'll make posts, designs or videos.", howToBuild: "Make three posts or designs for a local business or club, for free, to build a portfolio." },
  leadership: { type: "soft-skill", name: "Leading a team", category: "Leadership and management", importance: "helpful", why: "Coordinating people helps you grow into senior roles.", howToBuild: "Volunteer to lead a small project at school, church or in your community." },
  coding: { type: "technical", name: "Programming", category: "Technical", importance: "essential", why: "You'll build and fix software.", howToBuild: "Follow a free beginner coding course and build one small website." },
} satisfies Record<string, Requirement>;

/** A craft or service the person already has. Only used when they have one, never listed as a gap. */
const trade: Requirement = { type: "practical-experience", name: "Something to offer", category: "", importance: "essential", why: "A business needs something people will pay for.", howToBuild: "" };
/** Which skills fill a need: a trade fills only `trade`, and repairing things isn't programming. */
const fills = (n: Requirement, s: CareersInput["skills"][number]) =>
  n === trade ? isTradeSkill(s) : s.category === n.category && !isTradeSkill(s) && !(n.name === req.coding.name && s.name === "Technical troubleshooting");

const roles: Role[] = [
  { title: "Customer service representative", area: "Customer support and operations", summary: "Answering customer questions in person, by phone or online, and solving their problems.", styles: ["collaboration", "structure"], needs: [req.customer, req.communication, req.digital], grow: { name: "Handling complaints", why: "Calming upset customers and fixing problems is a big part of the job.", howToBuild: "Ask an experienced shop owner or customer service worker how they handle complaints, then practise with a friend." } },
  { title: "Sales assistant", area: "Sales and business development", summary: "Helping customers choose products, closing sales and keeping the shop or stock in order.", styles: ["collaboration", "flexibility"], needs: [req.selling, req.customer, req.numbers], grow: { name: "Product knowledge", why: "Customers trust sellers who know the products well.", howToBuild: "Pick five products you sell and write down what makes each one good for different customers." } },
  { title: "Small business owner", area: "Entrepreneurship", summary: "Running your own trade: buying, selling, keeping records and finding customers.", styles: ["independence", "flexibility"], needs: [trade, req.selling, req.numbers, { ...req.digital, importance: "helpful" }], grow: { name: "Pricing and profit", why: "Knowing your costs and margins keeps a business alive.", howToBuild: "Work out the cost and profit of three things you sell using a simple spreadsheet." } },
  { title: "Administrative assistant", area: "Customer support and operations", summary: "Keeping an office running: records, schedules, emails and documents.", styles: ["structure", "analytical"], needs: [req.organisation, req.digital, req.communication], grow: { name: "Professional email writing", why: "Admin roles send and answer many emails.", howToBuild: "Write three practice emails (a request, a reply, a reminder) and ask someone to check them." } },
  { title: "Bookkeeping assistant", area: "Finance and accounting", summary: "Recording money coming in and going out, and keeping accounts tidy.", styles: ["analytical", "structure"], needs: [req.numbers, req.organisation, req.digital], grow: { name: "Basic accounting", why: "Bookkeeping follows accounting rules for income and spending.", howToBuild: "Follow a free introductory bookkeeping course and record a month of real or sample transactions." } },
  { title: "Digital marketing specialist", area: "Marketing and communications", summary: "Planning and running online campaigns that bring customers to a business, then checking what worked.", styles: ["creativity", "analytical"], needs: [req.creative, req.digital, { ...req.selling, importance: "helpful", name: "Understanding customers and sales" }, { ...req.communication, importance: "helpful" }], grow: { name: "Marketing analytics", why: "Employers want to see which posts and ads actually bring sales.", howToBuild: "Track one week of posts for a business and write down which ones led to enquiries." } },
  { title: "Business development associate", area: "Sales and business development", summary: "Finding new customers and partners for a business, following up leads and keeping relationships strong.", styles: ["collaboration", "flexibility"], needs: [req.selling, req.communication, { ...req.digital, importance: "helpful" }, { ...req.organisation, importance: "helpful" }], grow: { name: "Pitching and proposals", why: "You'll need to explain clearly why a customer should choose you.", howToBuild: "Write a one-page pitch for a local business's product and practise presenting it." } },
  { title: "Social media manager", area: "Marketing and communications", summary: "Planning and making posts for a business and replying to its customers online.", styles: ["creativity", "flexibility"], needs: [req.creative, req.communication, { ...req.digital, importance: "helpful" }], grow: { name: "Content planning", why: "Businesses want regular posts planned around their goals.", howToBuild: "Make a two-week posting plan for a local business or club." } },
  { title: "Junior web developer", area: "Technology and software", summary: "Building and fixing websites and simple apps.", styles: ["analytical", "independence"], needs: [req.coding, { ...req.numbers, name: "Problem solving", importance: "helpful" }], grow: { name: "Version control (Git)", why: "Developers use Git to save and share their code.", howToBuild: "Follow a free Git tutorial and put one small project online." } },
  { title: "Teaching assistant or tutor", area: "Education and training", summary: "Helping learners understand topics, one to one or in small groups.", styles: ["collaboration", "structure"], needs: [req.communication, req.organisation, { ...req.leadership, importance: "helpful" }], grow: { name: "Lesson planning", why: "Good tutors plan what each session covers.", howToBuild: "Plan three short lessons on a topic you know well and try one with a younger learner." } },
  { title: "Community programme assistant", area: "Community and social impact", summary: "Helping run community or NGO programmes: events, outreach and records.", styles: ["collaboration", "flexibility"], needs: [req.customer, req.organisation, req.leadership], grow: { name: "Report writing", why: "Programmes report what they did to funders and partners.", howToBuild: "Write a one-page report on a community event you helped with." } },
  { title: "Event coordinator assistant", area: "Customer support and operations", summary: "Helping plan and run events: suppliers, schedules and guests.", styles: ["structure", "flexibility"], needs: [req.organisation, req.communication, req.leadership], grow: { name: "Budgeting", why: "Events have to stay within a budget.", howToBuild: "Make a simple budget for a small event, such as a birthday or club meeting." } },
];

/** What each role involves and where it leads. Demo text, deliberately general. */
const roleDetails: Record<string, { responsibilities: string[]; industries: string[]; jobTitles: string[]; progression: string; independentWork: string; demand: number }> = {
  "Customer service representative": { responsibilities: ["Answer customer questions by phone, chat or in person", "Solve problems and log each case", "Pass harder issues to the right team"], industries: ["Telecoms", "Banking", "Retail", "Online services"], jobTitles: ["Customer service representative", "Contact centre agent", "Customer support assistant"], progression: "Team lead, then customer experience or operations roles.", independentWork: "Some companies hire remote support agents.", demand: 4 },
  "Sales assistant": { responsibilities: ["Help customers choose products", "Handle payments", "Keep stock and displays in order"], industries: ["Retail", "Supermarkets", "Fashion", "Pharmacies"], jobTitles: ["Sales assistant", "Retail associate", "Cashier"], progression: "Senior sales, shop supervisor, then store or area manager.", independentWork: "Selling skills transfer directly to running your own trade.", demand: 4 },
  "Small business owner": { responsibilities: ["Buy stock and set prices", "Find and keep customers", "Keep records of money in and out"], industries: ["Trading", "Food", "Fashion", "Services"], jobTitles: ["Business owner", "Trader", "Online seller"], progression: "Grow from one product or stall to a bigger business, or a team.", independentWork: "This is independent work by nature, online or in person.", demand: 4 },
  "Administrative assistant": { responsibilities: ["Keep records and files", "Manage schedules and emails", "Prepare simple documents"], industries: ["Schools", "NGOs", "Small businesses", "Government offices"], jobTitles: ["Administrative assistant", "Office assistant", "Receptionist"], progression: "Office manager, executive assistant or operations roles.", independentWork: "Virtual assistant work can be done remotely or freelance.", demand: 3 },
  "Bookkeeping assistant": { responsibilities: ["Record income and spending", "Match receipts to records", "Help prepare monthly summaries"], industries: ["Accounting firms", "Small businesses", "NGOs"], jobTitles: ["Bookkeeping assistant", "Accounts assistant", "Accounts clerk"], progression: "Bookkeeper, then accountant with professional qualifications.", independentWork: "Freelance bookkeeping for small businesses is common.", demand: 3 },
  "Digital marketing specialist": { responsibilities: ["Plan online campaigns", "Create or brief content and ads", "Track results and report what worked"], industries: ["Marketing agencies", "Retail and e-commerce", "Fintech", "Fashion and beauty"], jobTitles: ["Digital marketing assistant", "Digital marketing executive", "Marketing intern"], progression: "Digital marketing executive, then campaign or marketing manager.", independentWork: "Freelance campaign work for small businesses is common.", demand: 4 },
  "Business development associate": { responsibilities: ["Find and contact potential customers", "Follow up enquiries and leads", "Keep records of deals and relationships"], industries: ["Telecoms and devices", "Fintech", "Logistics", "Retail and distribution"], jobTitles: ["Business development associate", "Sales executive", "Account executive"], progression: "Business development manager, then partnerships or sales lead.", independentWork: "Commission-based sales agent work is possible.", demand: 4 },
  "Social media manager": { responsibilities: ["Plan and make posts", "Reply to messages and comments", "Track what content works"], industries: ["Marketing agencies", "Fashion and beauty", "Food businesses", "NGOs"], jobTitles: ["Social media assistant", "Content assistant", "Digital marketing assistant"], progression: "Social media manager, then digital marketing roles.", independentWork: "Many small businesses hire freelancers to run their pages.", demand: 4 },
  "Junior web developer": { responsibilities: ["Build and update web pages", "Fix bugs", "Work with designers and other developers"], industries: ["Tech companies", "Agencies", "Banks", "Startups"], jobTitles: ["Junior web developer", "Front-end developer", "Web developer intern"], progression: "Developer, then senior developer or a specialist area.", independentWork: "Freelance websites for small businesses; many remote roles.", demand: 4 },
  "Teaching assistant or tutor": { responsibilities: ["Help learners with lessons", "Prepare materials", "Track how learners are doing"], industries: ["Schools", "Tutoring centres", "Online learning"], jobTitles: ["Teaching assistant", "Tutor", "Learning support assistant"], progression: "Teacher (with a teaching qualification) or education programme roles.", independentWork: "Private and online tutoring.", demand: 4 },
  "Community programme assistant": { responsibilities: ["Help run programme activities", "Register participants and keep records", "Collect feedback"], industries: ["NGOs", "Community organisations", "Faith groups", "Development agencies"], jobTitles: ["Programme assistant", "Community officer", "Outreach assistant"], progression: "Programme officer, then programme manager.", independentWork: "Freelance event or outreach support for small organisations.", demand: 3 },
  "Event coordinator assistant": { responsibilities: ["Plan schedules and suppliers", "Look after guests on the day", "Track costs"], industries: ["Events companies", "Hotels", "NGOs", "Churches and mosques"], jobTitles: ["Event assistant", "Events coordinator assistant", "Logistics assistant"], progression: "Event coordinator, then event manager.", independentWork: "Many event planners start as freelancers.", demand: 3 },
};

/** Future of work by area: general, labelled as outlook rather than prediction. */
const futureByArea: Partial<Record<Area, { lasting: string[]; automation: string[]; emerging: string[]; futureProofing: string }>> = {
  "Customer support and operations": { lasting: ["Handling difficult conversations with care", "Judging when a case needs a person"], automation: ["Answering simple, repeated questions (chatbots)", "Routine data entry"], emerging: ["Working alongside AI chat tools", "Basic data literacy"], futureProofing: "Get good at the cases AI tools pass on to people, and learn to use those tools well." },
  "Sales and business development": { lasting: ["Building trust with customers", "Negotiation"], automation: ["Simple stock and sales tracking", "Routine product descriptions"], emerging: ["Selling online and on social media", "Using AI tools to write and plan content"], futureProofing: "Combine personal selling with online channels, and use digital tools to track what sells." },
  Entrepreneurship: { lasting: ["Spotting opportunities", "Building relationships with customers"], automation: ["Bookkeeping and invoicing tasks", "Basic marketing copy"], emerging: ["Digital payments and online selling", "Using AI tools for marketing and planning"], futureProofing: "Learn the digital tools that save time on admin so you can focus on customers and growth." },
  "Finance and accounting": { lasting: ["Judgement and checking that numbers make sense", "Explaining figures to others"], automation: ["Data entry and matching transactions"], emerging: ["Accounting software", "Data literacy"], futureProofing: "Learn accounting software early and build the judgement to explain what the numbers mean." },
  "Marketing and communications": { lasting: ["Understanding an audience", "Creative ideas and storytelling"], automation: ["First drafts of posts and captions", "Scheduling and simple reporting"], emerging: ["Using AI tools for content, with your own judgement", "Reading simple analytics"], futureProofing: "Use AI tools to work faster, but build a portfolio that shows your own ideas and results." },
  "Technology and software": { lasting: ["Problem-solving", "Understanding what users need"], automation: ["Writing simple, repetitive code"], emerging: ["AI-assisted coding", "Security basics"], futureProofing: "Learn to use AI coding tools while building a solid grasp of how software works." },
  "Education and training": { lasting: ["Encouraging and supporting learners", "Explaining ideas in different ways"], automation: ["Marking simple quizzes", "Preparing first drafts of materials"], emerging: ["Using digital and AI learning tools", "Online teaching"], futureProofing: "Keep the human side of teaching at the centre and learn the digital tools that help learners." },
  "Community and social impact": { lasting: ["Building trust in communities", "Organising people"], automation: ["Routine reporting and data entry"], emerging: ["Digital data collection", "Online fundraising and outreach"], futureProofing: "Pair community skills with simple digital tools for records, reports and outreach." },
};

function routes(ageBand: AgeBand | null, title: string): string[] {
  const role = title.toLowerCase();
  switch (ageBand) {
    case "under-16":
      return ["Join a school club or take subjects linked to this work.", `Try a small project at home or in a family business that's like a ${role}'s work.`];
    case "16-17":
      return ["Take a short free online course in one of the skills below.", "Volunteer or do supervised part-time work in this area."];
    case "18-24":
      return ["Look for internships, apprenticeships or entry-level roles.", "Offer small freelance jobs to local businesses to build experience."];
    case "25-34":
    case "35-plus":
      return ["Show how your past experience transfers when you apply.", "Take a short course to fill the essential gaps, then apply for roles or start freelancing."];
    default:
      return ["Start with a small project or short free course, then look for openings."];
  }
}

const listOf = (items: string[]) => (items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} and ${items.at(-1)}`);

export function buildDemoCareers(input: CareersInput): ModelCareers {
  const shown = input.skills.filter((s) => s.type !== "inferred");
  const leadingDims = input.preferences.dimensions.filter((d) => d.level === "strong" || d.level === "moderate");
  const leading = new Set(leadingDims.map((d) => d.key));
  // How strongly the person leans towards the styles a role suits (sum of their averages). Only breaks ties.
  const styleStrength = (styles: readonly string[]) => leadingDims.filter((d) => styles.includes(d.key)).reduce((n, d) => n + d.average, 0);
  const interests = new Set(input.interests.areas);

  const scored = roles
    .map((role) => {
      // One need per skill: two needs in the same category mustn't count the same skill twice.
      const matched = role.needs
        .flatMap((n) => shown.filter((s) => fills(n, s)).slice(0, 1).map((s) => ({ n, s })))
        .filter((m, i, all) => all.findIndex((x) => x.s.id === m.s.id) === i);
      // Missing requirements, plus one skill that would take them further in the role.
      const gaps = [...role.needs.filter((n) => n !== trade && !matched.some((m) => m.n === n)), { ...role.grow, category: "", importance: "helpful" as const, type: "industry-knowledge" as const }];
      const styleMatch = role.styles.filter((k) => leading.has(k));
      return { role, matched, gaps, styleMatch };
    })
    // Only roles the person's skills support.
    .filter((r) => r.matched.length > 0)
    // Skills first; then interests; preferences only break ties.
    .sort(
      (a, b) =>
        b.matched.length - a.matched.length ||
        Number(interests.has(b.role.area)) - Number(interests.has(a.role.area)) ||
        styleStrength(b.role.styles) - styleStrength(a.role.styles),
    )
    .slice(0, 3);

  return {
    intro:
      "This is a demo built from simple rules. These paths use skills you've already shown or told us about, with the skills to build next. The full AI analysis gives more personal suggestions.",
    paths: scored.map(({ role, matched, gaps, styleMatch }) => ({
      title: role.title,
      area: role.area,
      summary: role.summary,
      whyFit: `You already have ${listOf(matched.map((m) => m.s.name.toLowerCase()))}, which this work uses every day.`,
      styleFit: styleMatch.length
        ? `This often suits people with your preference for ${styleMatch.map((k) => dimensions[k].label.toLowerCase()).join(" and ")}.`
        : "People with many different working styles do well here, so you can shape the role around how you like to work.",
      matchedSkills: matched.map((m) => ({ skillId: m.s.id, how: `Useful here because ${m.n.why.charAt(0).toLowerCase()}${m.n.why.slice(1)}` })),
      gaps: gaps.map(({ name, importance, type, why, howToBuild }) => ({ name, importance, type, why, howToBuild })),
      entryRoutes: routes(input.ageBand, role.title),
      responsibilities: roleDetails[role.title]?.responsibilities ?? [],
      industries: roleDetails[role.title]?.industries ?? [],
      difficulty: "low" as const,
      difficultyReason: "",
      opportunities: {
        jobTitles: roleDetails[role.title]?.jobTitles ?? [role.title],
        progression: roleDetails[role.title]?.progression ?? "",
        independentWork: input.ageBand === "under-16" ? "" : (roleDetails[role.title]?.independentWork ?? ""),
      },
      fit: {
        personality: 3 + Math.min(2, styleMatch.length),
        personalityReason: styleMatch.length
          ? `Matches your preference for ${styleMatch.map((k) => dimensions[k].label.toLowerCase()).join(" and ")}.`
          : "Neither a strong match nor a clash with how you like to work.",
        // The demo only knows whether education was described, so it never scores above the middle.
        education: input.education?.length ? 3 : 0,
        educationReason: input.education?.length ? `You've told us about ${input.education[0].title}; the full AI reads how it supports this path.` : "",
        opportunity: roleDetails[role.title]?.demand ?? 3,
        opportunityReason: "Demo estimate of how much this work is needed.",
      },
      future: futureByArea[role.area] ?? { lasting: [], automation: [], emerging: [], futureProofing: "" },
    })),
  };
}
