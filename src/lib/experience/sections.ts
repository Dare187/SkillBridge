/** Form configuration for each experience section. Labels change per section; the stored entry shape does not. */
export const experienceSections = [
  {
    key: "education",
    title: "Education",
    intro: "Schools, universities, courses, apprenticeships or self-taught learning.",
    labels: { title: "Qualification or course", organisation: "School or provider", period: "When" },
    placeholders: {
      title: "e.g. BSc Economics, WAEC, Google Data Analytics certificate",
      organisation: "e.g. University of Lagos, Coursera",
      period: "e.g. 2019–2023",
      description: "What did you study? Any projects, roles or results you're proud of?",
    },
  },
  {
    key: "formalWork",
    title: "Formal work",
    intro: "Paid jobs, internships, NYSC or contract work.",
    labels: { title: "Role", organisation: "Employer", period: "When" },
    placeholders: {
      title: "e.g. Customer service intern",
      organisation: "e.g. MTN Nigeria",
      period: "e.g. Jan–Jun 2024",
      description: "What did you do day to day? What were you responsible for? What changed because of you?",
    },
  },
  {
    key: "informalWork",
    title: "Informal work",
    intro: "Side hustles, family business, freelancing, caring responsibilities, helping others for money or not.",
    labels: { title: "What you did", organisation: "Where or for whom", period: "When" },
    placeholders: {
      title: "e.g. Ran my mum's provisions shop on weekends",
      organisation: "e.g. Family business, Ibadan",
      period: "e.g. 2018–present",
      description: "Describe what you actually did: handling money, customers, stock, scheduling, problem-solving…",
    },
  },
  {
    key: "hobbies",
    title: "Hobbies and interests",
    intro: "Things you do for fun or curiosity: gaming, music, design, sport, coding, writing, fixing things.",
    labels: { title: "Hobby or interest", organisation: "Where or with whom (optional)", period: "How long" },
    placeholders: {
      title: "e.g. Editing videos for my YouTube channel",
      organisation: "e.g. Personal channel",
      period: "e.g. 3 years",
      description: "What do you do, how often, and what have you made or learned?",
    },
  },
  {
    key: "community",
    title: "Community involvement",
    intro: "Volunteering, religious groups, student unions, clubs, NGOs, organising events.",
    labels: { title: "Role or activity", organisation: "Group or organisation", period: "When" },
    placeholders: {
      title: "e.g. Youth fellowship secretary",
      organisation: "e.g. RCCG youth church",
      period: "e.g. 2021–2023",
      description: "What were you responsible for? Who did you work with? What did you organise or improve?",
    },
  },
  {
    key: "achievements",
    title: "Personal achievements",
    intro: "Anything you're proud of: awards, competitions, goals reached, challenges overcome.",
    labels: { title: "Achievement", organisation: "Context (optional)", period: "When" },
    placeholders: {
      title: "e.g. Won 2nd place in a state debate competition",
      organisation: "e.g. Secondary school",
      period: "e.g. 2017",
      description: "What happened, what did you do to get there, and why does it matter to you?",
    },
  },
] as const;

export type ExperienceSectionKey = (typeof experienceSections)[number]["key"];
export const experienceSectionKeys = experienceSections.map((s) => s.key) as [ExperienceSectionKey, ...ExperienceSectionKey[]];

/** Broad areas people can tick in the career-interests step. */
export const careerInterestAreas = [
  "Technology and software",
  "Data and analysis",
  "Design and creative media",
  "Marketing and communications",
  "Sales and business development",
  "Customer support and operations",
  "Finance and accounting",
  "Education and training",
  "Health and care",
  "Community and social impact",
  "Trades and hands-on technical work",
  "Entrepreneurship",
] as const;
