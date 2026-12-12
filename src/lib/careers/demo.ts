import type { careerInterestAreas } from "@/lib/experience/sections";
import type { DimensionKey } from "@/lib/preferences/questions";
import { dimensions } from "@/lib/preferences/questions";
import type { AgeBand } from "@/lib/about/schema";
import type { CareersInput, ModelCareers } from "./schema";

/**
 * Demo mode (no AI key): rule-based career paths. Each role lists the skill categories it needs;
 * the person's skills fill some, the rest become gaps. Preferences only reorder roles their
 * skills support. Always labelled as a demo and checked by the same validation as AI output.
 */

type Area = (typeof careerInterestAreas)[number];
type Requirement = { name: string; category: string; importance: "essential" | "helpful"; why: string; howToBuild: string };
type Role = { title: string; area: Area; summary: string; styles: DimensionKey[]; needs: Requirement[]; grow: Omit<Requirement, "category" | "importance"> };

const req = {
  customer: { name: "Customer service", category: "Communication and interpersonal", importance: "essential", why: "Most of the day is spent helping people.", howToBuild: "Volunteer at a front desk, shop or church event where you deal with people." },
  communication: { name: "Clear communication", category: "Communication and interpersonal", importance: "essential", why: "You'll explain things to customers and colleagues.", howToBuild: "Practise by writing short updates or explaining a topic to a friend." },
  digital: { name: "Basic digital skills", category: "Digital and technology", importance: "essential", why: "The work uses email, spreadsheets and online tools.", howToBuild: "Take a free online course in spreadsheets and email, and practise on a real task." },
  organisation: { name: "Organisation", category: "Operational and organisational", importance: "essential", why: "You'll keep tasks, records and schedules in order.", howToBuild: "Plan and track a small event or a week of tasks with a simple checklist." },
  numbers: { name: "Working with numbers", category: "Analytical and cognitive", importance: "essential", why: "You'll track figures and check they add up.", howToBuild: "Keep a simple budget or sales record in a spreadsheet for a month." },
  selling: { name: "Selling", category: "Commercial and entrepreneurial", importance: "essential", why: "The job is about finding and keeping customers.", howToBuild: "Sell a small product to friends or neighbours and note what works." },
  creative: { name: "Content creation", category: "Creative", importance: "essential", why: "You'll make posts, designs or videos.", howToBuild: "Make three posts or designs for a local business or club, for free, to build a portfolio." },
  leadership: { name: "Leading a team", category: "Leadership and management", importance: "helpful", why: "Coordinating people helps you grow into senior roles.", howToBuild: "Volunteer to lead a small project at school, church or in your community." },
  coding: { name: "Programming", category: "Technical", importance: "essential", why: "You'll build and fix software.", howToBuild: "Follow a free beginner coding course and build one small website." },
} satisfies Record<string, Requirement>;

const roles: Role[] = [
  { title: "Customer service representative", area: "Customer support and operations", summary: "Answering customer questions in person, by phone or online, and solving their problems.", styles: ["collaboration", "structure"], needs: [req.customer, req.communication, req.digital], grow: { name: "Handling complaints", why: "Calming upset customers and fixing problems is a big part of the job.", howToBuild: "Ask an experienced shop owner or customer service worker how they handle complaints, then practise with a friend." } },
  { title: "Sales assistant", area: "Sales and business development", summary: "Helping customers choose products, closing sales and keeping the shop or stock in order.", styles: ["collaboration", "flexibility"], needs: [req.selling, req.customer, req.numbers], grow: { name: "Product knowledge", why: "Customers trust sellers who know the products well.", howToBuild: "Pick five products you sell and write down what makes each one good for different customers." } },
  { title: "Small business owner", area: "Entrepreneurship", summary: "Running your own trade: buying, selling, keeping records and finding customers.", styles: ["independence", "flexibility"], needs: [req.selling, req.numbers, { ...req.digital, importance: "helpful" }], grow: { name: "Pricing and profit", why: "Knowing your costs and margins keeps a business alive.", howToBuild: "Work out the cost and profit of three things you sell using a simple spreadsheet." } },
  { title: "Administrative assistant", area: "Customer support and operations", summary: "Keeping an office running: records, schedules, emails and documents.", styles: ["structure", "analytical"], needs: [req.organisation, req.digital, req.communication], grow: { name: "Professional email writing", why: "Admin roles send and answer many emails.", howToBuild: "Write three practice emails (a request, a reply, a reminder) and ask someone to check them." } },
  { title: "Bookkeeping assistant", area: "Finance and accounting", summary: "Recording money coming in and going out, and keeping accounts tidy.", styles: ["analytical", "structure"], needs: [req.numbers, req.organisation, req.digital], grow: { name: "Basic accounting", why: "Bookkeeping follows accounting rules for income and spending.", howToBuild: "Follow a free introductory bookkeeping course and record a month of real or sample transactions." } },
  { title: "Social media assistant", area: "Marketing and communications", summary: "Planning and making posts for a business and replying to its customers online.", styles: ["creativity", "flexibility"], needs: [req.creative, req.communication, { ...req.digital, importance: "helpful" }], grow: { name: "Content planning", why: "Businesses want regular posts planned around their goals.", howToBuild: "Make a two-week posting plan for a local business or club." } },
  { title: "Junior web developer", area: "Technology and software", summary: "Building and fixing websites and simple apps.", styles: ["analytical", "independence"], needs: [req.coding, { ...req.numbers, name: "Problem solving", importance: "helpful" }], grow: { name: "Version control (Git)", why: "Developers use Git to save and share their code.", howToBuild: "Follow a free Git tutorial and put one small project online." } },
  { title: "Teaching assistant or tutor", area: "Education and training", summary: "Helping learners understand topics, one to one or in small groups.", styles: ["collaboration", "structure"], needs: [req.communication, req.organisation, { ...req.leadership, importance: "helpful" }], grow: { name: "Lesson planning", why: "Good tutors plan what each session covers.", howToBuild: "Plan three short lessons on a topic you know well and try one with a younger learner." } },
  { title: "Community programme assistant", area: "Community and social impact", summary: "Helping run community or NGO programmes: events, outreach and records.", styles: ["collaboration", "flexibility"], needs: [req.customer, req.organisation, req.leadership], grow: { name: "Report writing", why: "Programmes report what they did to funders and partners.", howToBuild: "Write a one-page report on a community event you helped with." } },
  { title: "Event coordinator assistant", area: "Customer support and operations", summary: "Helping plan and run events: suppliers, schedules and guests.", styles: ["structure", "flexibility"], needs: [req.organisation, req.communication, req.leadership], grow: { name: "Budgeting", why: "Events have to stay within a budget.", howToBuild: "Make a simple budget for a small event, such as a birthday or club meeting." } },
];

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
  const leading = new Set(input.preferences.dimensions.filter((d) => d.level === "strong" || d.level === "moderate").map((d) => d.key));
  const interests = new Set(input.interests.areas);

  const scored = roles
    .map((role) => {
      const matched = role.needs.flatMap((n) => shown.filter((s) => s.category === n.category).slice(0, 1).map((s) => ({ n, s })));
      // Missing requirements, plus one skill that would take them further in the role.
      const gaps = [...role.needs.filter((n) => !matched.some((m) => m.n === n)), { ...role.grow, category: "", importance: "helpful" as const }];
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
        b.styleMatch.length - a.styleMatch.length,
    )
    .slice(0, 3);

  return {
    intro:
      "This is a demo built from simple rules. These paths use skills you've already shown or told us about, with the skills to build next. The full AI analysis gives more personal suggestions.",
    paths: scored.map(({ role, matched, gaps, styleMatch }) => ({
      title: role.title,
      area: role.area,
      summary: role.summary,
      whyFit: `You already have ${listOf(matched.map((m) => `${m.s.name.toLowerCase()} (${m.s.type})`))}, which this work uses every day.`,
      styleFit: styleMatch.length
        ? `This often suits people with your preference for ${styleMatch.map((k) => dimensions[k].label.toLowerCase()).join(" and ")}.`
        : "People with many different working styles do well here, so you can shape the role around how you like to work.",
      matchedSkills: matched.map((m) => ({ skillId: m.s.id, how: `Useful here because ${m.n.why.charAt(0).toLowerCase()}${m.n.why.slice(1)}` })),
      gaps: gaps.map(({ name, importance, why, howToBuild }) => ({ name, importance, why, howToBuild })),
      entryRoutes: routes(input.ageBand, role.title),
    })),
  };
}
