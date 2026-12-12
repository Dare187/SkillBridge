/**
 * Screen 3 ("What have you done?"): activity cards and their follow-up questions.
 * Follow-ups are clickable options; a short optional note is offered only where context helps.
 * Question ids are globally unique ("<activity>.<question>") because answers are stored by id.
 */

export type Option = { id: string; label: string };
export type FollowUp = {
  id: string;
  prompt: string;
  kind: "multi" | "single";
  options: Option[];
  /** Ask only when an earlier answer makes it relevant, so people aren't asked things they've already answered. */
  showIf?: { question: string; anyOf: string[] };
};
export type Activity = {
  id: string;
  label: string;
  /** Short noun phrase used in summaries, e.g. "Selling". */
  short: string;
  followUps: FollowUp[];
  /** Placeholder for the optional short note. Omit to hide the note field. */
  notePrompt?: string;
};

const o = (...labels: string[]): Option[] =>
  labels.map((label) => ({ id: label.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, ""), label }));
const yesNo = o("Yes", "No");

const baseActivities = [
  {
    id: "selling",
    label: "I sell products or services",
    short: "Selling",
    followUps: [
      { id: "selling.what", prompt: "What do you sell?", kind: "multi", options: o("Physical products", "Digital products", "Services", "Other") },
      { id: "selling.channels", prompt: "How do you usually sell?", kind: "multi", options: o("WhatsApp", "Instagram", "Physical shop", "Website", "Word of mouth") },
      { id: "selling.enquiries", prompt: "Have you handled customer enquiries?", kind: "single", options: yesNo },
      { id: "selling.orders", prompt: "Have you managed payments or orders?", kind: "single", options: yesNo },
    ],
    notePrompt: "Optional: what do you sell? e.g. hair products, phone accessories, catering",
  },
  {
    id: "content",
    label: "I create content",
    short: "Content creation",
    followUps: [
      { id: "content.types", prompt: "What type of content do you create?", kind: "multi", options: o("Videos", "Written content", "Photography", "Educational content", "Other") },
      { id: "content.platforms", prompt: "Which platforms do you use?", kind: "multi", options: o("TikTok", "Instagram", "YouTube", "Facebook", "Other") },
      { id: "content.frequency", prompt: "How often do you post?", kind: "single", options: o("Weekly or more", "A few times a month", "Occasionally") },
    ],
  },
  {
    id: "design",
    label: "I design graphics",
    short: "Graphic design",
    followUps: [
      { id: "design.tools", prompt: "What tools have you used?", kind: "multi", options: o("Canva", "Photoshop", "Illustrator", "Figma", "Other") },
      { id: "design.outputs", prompt: "What have you designed?", kind: "multi", options: o("Flyers and posters", "Logos and branding", "Social media graphics", "App or website screens", "Other") },
      { id: "design.forOthers", prompt: "Have you designed for other people or businesses?", kind: "single", options: yesNo },
      { id: "design.samples", prompt: "Do you have samples of your work?", kind: "single", options: o("Yes, I can upload or link them", "Not yet") },
    ],
  },
  {
    id: "events",
    label: "I organise events",
    short: "Event organising",
    followUps: [
      { id: "events.types", prompt: "What type of events have you helped organise?", kind: "multi", options: o("Church events", "School events", "Community events", "Business events", "Other") },
      { id: "events.responsibilities", prompt: "What responsibilities have you handled?", kind: "multi", options: o("Planning", "Budgeting", "Coordination", "Publicity", "Registration", "Logistics") },
      { id: "events.size", prompt: "How big was the largest event?", kind: "single", options: o("Under 50 people", "50 to 200 people", "Over 200 people") },
    ],
  },
  {
    id: "teaching",
    label: "I help or teach people",
    short: "Helping and teaching",
    followUps: [
      { id: "teaching.who", prompt: "Who have you helped?", kind: "multi", options: o("Children", "Students", "Friends or family", "Community members", "Other") },
      { id: "teaching.ways", prompt: "How do you usually help?", kind: "multi", options: o("Teaching", "Mentoring", "Giving advice", "Technical support") },
      { id: "teaching.duration", prompt: "For how long?", kind: "single", options: o("Once or twice", "A few months", "Over a year") },
    ],
    notePrompt: "Optional: what do you teach or help with? e.g. maths, coding, exam prep",
  },
  {
    id: "software",
    label: "I build websites or software",
    short: "Building software",
    followUps: [
      { id: "software.tech", prompt: "What have you worked with?", kind: "multi", options: o("HTML/CSS", "JavaScript", "React", "Next.js", "Python", "Other") },
      { id: "software.projects", prompt: "Have you completed any projects?", kind: "single", options: yesNo },
      { id: "software.projectTypes", prompt: "What kind of projects?", kind: "multi", options: o("Personal projects", "School projects", "For clients or a business", "Open source") },
    ],
    notePrompt: "Optional: name a project you're proud of",
  },
  {
    id: "social",
    label: "I manage social media pages",
    short: "Social media management",
    followUps: [
      { id: "social.platforms", prompt: "Which platforms?", kind: "multi", options: o("Instagram", "Facebook", "TikTok", "X (Twitter)", "LinkedIn", "WhatsApp Business") },
      { id: "social.forWho", prompt: "Whose pages have you managed?", kind: "multi", options: o("My own business", "Someone else's business", "A church or community group", "My personal brand") },
      { id: "social.tasks", prompt: "What do you do on the pages?", kind: "multi", options: o("Post content", "Reply to messages", "Run ads", "Track growth and insights", "Schedule posts") },
    ],
  },
  {
    id: "volunteer",
    label: "I volunteer in my community",
    short: "Volunteering",
    followUps: [
      { id: "volunteer.where", prompt: "Where do you volunteer?", kind: "multi", options: o("Religious group", "NGO or charity", "School or student union", "Estate or community association", "Other") },
      { id: "volunteer.roles", prompt: "What have you done?", kind: "multi", options: o("Organising", "Fundraising", "Teaching or mentoring", "Caring for people", "Logistics", "Publicity") },
      { id: "volunteer.duration", prompt: "For how long?", kind: "single", options: o("Under 6 months", "6 months to 2 years", "Over 2 years") },
    ],
  },
  {
    id: "data",
    label: "I work with data",
    short: "Working with data",
    followUps: [
      { id: "data.tools", prompt: "What tools have you used?", kind: "multi", options: o("Excel or Google Sheets", "SQL", "Python", "Power BI or Tableau", "Other") },
      { id: "data.tasks", prompt: "What have you done with data?", kind: "multi", options: o("Kept records", "Built reports or charts", "Cleaned messy data", "Ran surveys or research", "Analysed data to make decisions") },
      { id: "data.forWho", prompt: "Who was it for?", kind: "multi", options: o("School or coursework", "A job or internship", "My own business", "Someone else's business") },
    ],
  },
  {
    id: "repair",
    label: "I repair or build things",
    short: "Repairing and building",
    followUps: [
      { id: "repair.what", prompt: "What do you repair or build?", kind: "multi", options: o("Phones and electronics", "Computers", "Vehicles", "Furniture or woodwork", "Electrical wiring", "Plumbing", "Clothes and tailoring", "Other") },
      { id: "repair.forOthers", prompt: "Do you do it for other people?", kind: "single", options: o("Yes, for payment", "Yes, for free", "No, just for myself") },
    ],
  },
  {
    id: "lead",
    label: "I lead or coordinate groups",
    short: "Leading groups",
    followUps: [
      { id: "lead.groups", prompt: "What groups have you led or coordinated?", kind: "multi", options: o("Class or study group", "Church or youth group", "Club or society", "Team at work", "Community or estate group", "Other") },
      { id: "lead.tasks", prompt: "What did you do?", kind: "multi", options: o("Shared out tasks", "Ran meetings", "Kept people informed", "Settled disagreements", "Tracked progress") },
      { id: "lead.size", prompt: "How many people?", kind: "single", options: o("Under 10", "10 to 50", "Over 50") },
    ],
  },
  {
    id: "problems",
    label: "I solve practical problems",
    short: "Solving problems",
    followUps: [
      { id: "problems.kind", prompt: "What kind of problems?", kind: "multi", options: o("Fixing things that broke", "Making a process faster or cheaper", "Helping people sort out issues", "Finding information others couldn't", "Other") },
      { id: "problems.where", prompt: "Where?", kind: "multi", options: o("At home or for family", "At school", "At work", "In my business", "In my community") },
      { id: "problems.tech", prompt: "Have you used technology to improve how something is done?", kind: "single", options: yesNo },
    ],
  },
  {
    id: "other",
    label: "Other activities",
    short: "Other activities",
    followUps: [],
    notePrompt: "Tell us briefly what you've done",
  },
] as const satisfies readonly Activity[];

export type ActivityId = (typeof baseActivities)[number]["id"];

export const HOW_LEARNED = "i-ve-learned-about-it-not-done-it-yet";
const did = ["on-my-own", "with-help-or-guidance"];

/**
 * Questions that separate knowing about something from doing it: how they did it, how often, and what came of it.
 * "How often" and "result" are only asked once they say they've actually done it.
 */
function evidenceFollowUps(id: string): FollowUp[] {
  return [
    { id: `${id}.how`, prompt: "How did you do it?", kind: "single", options: o("On my own", "With help or guidance", "I've learned about it, not done it yet") },
    { id: `${id}.often`, prompt: "How many times have you done it?", kind: "single", options: o("Once", "A few times", "Many times, in different situations"), showIf: { question: `${id}.how`, anyOf: did } },
    { id: `${id}.result`, prompt: "Can you point to a result?", kind: "single", options: o("Yes, something I can show or describe", "Not yet"), showIf: { question: `${id}.how`, anyOf: did } },
  ];
}

export const activities: readonly (Activity & { id: ActivityId })[] = (baseActivities as readonly (Activity & { id: ActivityId })[]).map((a) =>
  a.id === "other"
    ? a
    : {
        ...a,
        followUps: [...a.followUps, ...evidenceFollowUps(a.id)],
        notePrompt: a.notePrompt ?? "Optional: one example — what you did, how you did it, and what came of it",
      },
);

/** Whether a follow-up should be asked, given the answers so far. */
export const followUpShown = (q: FollowUp, answers: Record<string, string[]>) =>
  !q.showIf || (answers[q.showIf.question] ?? []).some((a) => q.showIf!.anyOf.includes(a));
export const activityIds = baseActivities.map((a) => a.id) as [ActivityId, ...ActivityId[]];

export const followUpIndex: Map<string, { activity: Activity; question: FollowUp }> = new Map(
  (activities as readonly Activity[]).flatMap((activity) => activity.followUps.map((question) => [question.id, { activity, question }] as const)),
);

export function getActivity(id: string): Activity | undefined {
  return (activities as readonly Activity[]).find((a) => a.id === id);
}
