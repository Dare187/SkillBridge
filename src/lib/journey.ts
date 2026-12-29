/** The SkillBridge user journey, in order. Shared by the landing page and the app shell. */
export const journeySteps = [
  {
    slug: "experience",
    title: "Tell us about you",
    summary: "The basics, your education and interests, and the things you've actually done: selling, designing, organising, helping.",
  },
  {
    slug: "preferences",
    title: "Explore how you like to work",
    summary: "Eight quick statements on collaboration, independence, analytical thinking, creativity, structure and flexibility.",
  },
  {
    slug: "skills",
    title: "See your skills, with evidence",
    summary: "Transferable skills drawn from your own story, each linked to what you told us.",
  },
  {
    slug: "insights",
    title: "Bring it together",
    summary: "Your strengths and how you like to work, combined into directions worth exploring.",
  },
  {
    slug: "careers",
    title: "Discover career paths",
    summary: "Two or three paths backed by your skills, with an indicative fit estimate, the gaps to close and how AI is changing the work.",
  },
  {
    slug: "roadmap",
    title: "Follow a 90-day roadmap",
    summary: "Learn for 30 days, build for 30 days, then get ready for opportunities.",
  },
  {
    slug: "proof-of-work",
    title: "Build proof of work",
    summary: "Practical projects with clear instructions, outputs and evidence to show employers.",
  },
  {
    slug: "opportunities",
    title: "Find opportunities",
    summary: "Jobs, internships, training, mentors and communities, with sample data clearly marked.",
  },
] as const;

export type JourneyStep = (typeof journeySteps)[number];
