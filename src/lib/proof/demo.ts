import type { ModelProjects, ProjectsInput } from "./schema";

/**
 * Demo mode (no AI key): rule-based projects built from the path's gaps and the person's skills.
 * Labelled as a demo and checked by the same validation as AI output.
 */
export function buildDemoProjects(input: ProjectsInput): ModelProjects {
  const { path, haveSkills, ageBand } = input;
  const role = path.title.toLowerCase();
  const gaps = [...path.gaps].sort((a, b) => (a.importance === b.importance ? 0 : a.importance === "essential" ? -1 : 1)).map((g) => g.name);
  const have = haveSkills.length ? haveSkills : gaps;
  const firstGap = gaps[0] ?? have[1] ?? have[0];
  const minor = ageBand === "under-16" || ageBand === "16-17";
  const helpWho = minor ? "a family member, your school or a club" : "a family member, friend or small local business";
  const toolsByArea: Record<string, string[]> = {
    "Marketing and communications": ["Canva (free)", "Google Sheets", "Instagram or WhatsApp Business", "Your phone camera"],
    "Sales and business development": ["Google Sheets", "WhatsApp Business", "Google Docs"],
    "Technology and software": ["VS Code (free)", "GitHub (free)", "A web browser"],
    "Data and analysis": ["Google Sheets", "Looker Studio (free)"],
    "Design and creative media": ["Canva (free)", "Figma (free plan)", "Your phone camera"],
  };
  const tools = toolsByArea[path.area] ?? ["Google Docs or a notebook", "Your phone camera", "WhatsApp"];
  const marketing = path.area === "Marketing and communications" && !minor;

  return {
    intro: `These are demo projects built from simple rules, so you have real work to show for ${role}. Start with the small one, and add your proof as you go.`,
    projects: [
      {
        title: `Help ${minor ? "someone you know" : "a small business"} with a real task`,
        summary: `Use what you can already do to finish one small, real piece of ${role} work for ${helpWho}.`,
        level: "starter",
        skills: [have[0], firstGap].filter(Boolean),
        steps: [
          `Ask ${helpWho} about one small problem a ${role} could help with.`,
          "Agree what you will make and when you will finish it. Write it down in one or two lines.",
          `Do the work, using your ${have[0].toLowerCase()} and what you are learning about ${firstGap.toLowerCase()}.`,
          "Show them the result and ask what worked and what you could improve.",
          "Make one improvement, then write a few lines about what you did.",
        ],
        deliverables: ["The finished piece of work", "A short write-up of what you did"],
        evidence: ["Before and after photos or screenshots", "A short write-up of what you did and what changed", "A thank-you message or feedback from the person you helped"],
        showEmployers: `Describe the problem, what you did and the result in three sentences. Bring the photos or file so they can see the work.`,
        hours: 6,
        tools,
      },
      marketing
        ? {
            title: "Create a 7-day marketing campaign for a small Nigerian business",
            summary: "Plan a week of content for a real small business near you, design some of it, and explain why it should work.",
            level: "stretch" as const,
            skills: [firstGap, have[0]].filter(Boolean),
            steps: [
              "Choose a small business you know, such as a shop, salon or food seller, and ask if you can plan a week of posts for them.",
              "Write down who their customers are and what the business wants more of (for example enquiries or visits).",
              "Write seven content ideas, one for each day, with a short caption for each.",
              "Design three of the posts as graphics.",
              "Put the seven posts into a simple posting schedule with days and times.",
              "Write a short report: the goal, who it's for, the plan and how you'd check if it worked.",
            ],
            deliverables: ["Seven content ideas with captions", "Three sample graphics", "A posting schedule and a short campaign report"],
            evidence: ["The content calendar", "The three graphics", "The campaign report", "Feedback from the business owner"],
            showEmployers: "Walk them through the goal, the calendar and the graphics, and say what you would measure. Bring the files.",
            hours: 12,
            tools,
          }
        : {
        title: `Build a ${firstGap.toLowerCase()} sample`,
        summary: `Make a small sample that shows you can use ${firstGap.toLowerCase()}, the skill this path needs most.`,
        level: "stretch",
        skills: [firstGap, gaps[1] ?? have[0]].filter(Boolean),
        steps: [
          `Pick a realistic example of ${role} work that needs ${firstGap.toLowerCase()}.`,
          "Find a free guide or video that shows a good example, and note what makes it good.",
          "Make your own version, step by step, using free tools on your phone or a computer.",
          "Ask someone you trust to look at it and tell you one thing to improve.",
          "Improve it and save the final version with a clear name.",
        ],
        deliverables: ["Your finished sample", "Your first draft, to show how you improved"],
        evidence: ["The finished file or photos of it", "A short write-up of how you made it"],
        showEmployers: `Show the first draft and the final version side by side, and explain what you changed and why.`,
        hours: 10,
        tools,
      },
      {
        title: "Write a one-page case study",
        summary: `Turn your projects into a short story an employer or programme can read in two minutes.`,
        level: "stretch",
        skills: [have[1] ?? have[0], firstGap].filter(Boolean),
        steps: [
          "Choose your best project so far.",
          "Write three short parts: the problem, what you did, and what changed.",
          "Add one or two photos or screenshots of the work.",
          "Ask someone to read it and tell you if anything is unclear, then fix it.",
        ],
        deliverables: ["A one-page case study"],
        evidence: ["The case study as a PDF or a link"],
        showEmployers: "Attach it to applications or share the link when you introduce yourself. Keep it to one page.",
        hours: 3,
        tools: ["Google Docs", "Your phone camera"],
      },
    ],
  };
}
