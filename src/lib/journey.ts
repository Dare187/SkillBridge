/** The Discover steps, in order. Build (roadmap) and Become (opportunities) can be started on their own, so they aren't numbered. */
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
] as const;

export type JourneyStep = (typeof journeySteps)[number];
