import type { ModelRoadmap, RoadmapInput } from "./schema";

/**
 * Demo mode (no AI key): a rule-based 90-day roadmap built from the path's gaps and the person's
 * skills. Always labelled as a demo and checked by the same validation as AI output.
 */
type Task = ModelRoadmap["phases"][number]["weeks"][number]["tasks"][number];

function split(hours: number): [number, number] {
  if (hours <= 2) return [hours, 0];
  const main = Math.round(hours * 0.6 * 2) / 2;
  return [main, hours - main];
}

export function buildDemoRoadmap(input: RoadmapInput): ModelRoadmap {
  const { path, hoursPerWeek: h, ageBand } = input;
  const [main, extra] = split(h);
  const gaps = [...path.gaps].sort((a, b) => (a.importance === b.importance ? 0 : a.importance === "essential" ? -1 : 1));
  const have = input.haveSkills;
  const practise = (input.practiseSkills ?? []).slice(0, 3);
  const gapAt = (i: number) => gaps[i % Math.max(gaps.length, 1)];
  const haveAt = (i: number) => have[i % Math.max(have.length, 1)];
  const skillFor = (i: number) => (gaps.length ? gapAt(i).name : haveAt(i));
  const role = path.title.toLowerCase();
  const under16 = ageBand === "under-16";
  const minor = under16 || ageBand === "16-17";

  const pair = (first: Task, second?: Task): Task[] => (extra > 0 && second ? [first, { ...second, hours: extra }] : [first]);

  // When there are fewer gaps than weeks, later weeks go deeper on the same skill instead of repeating.
  const learnSteps = [
    { title: (n: string) => `Learn the basics of ${n}`, output: (n: string) => `Notes on what you learned about ${n}` },
    { title: (n: string) => `Go a step further with ${n}`, output: (n: string) => `A short list of what you can now do in ${n}` },
    { title: (n: string) => `Use ${n} with real people`, output: () => "Feedback from one person" },
    { title: (n: string) => `Check what you've learned in ${n}`, output: () => "A list of what to keep practising" },
  ];
  const learnWeeks = [1, 2, 3, 4].map((week, i) => {
    const gap = gapAt(i);
    const name = skillFor(i);
    const round = gaps.length ? Math.floor(i / gaps.length) : i;
    const step = learnSteps[Math.min(round, 3)];
    const lower = name.toLowerCase();
    return {
      week,
      focus: name,
      tasks: pair(
        {
          title: step.title(lower),
          detail:
            round === 0
              ? gap
                ? gap.howToBuild
                : `Find a free online tutorial on ${lower} and follow it step by step.`
              : round === 1
                ? `Find one more free lesson or video on ${lower} that goes beyond the basics, and try it out.`
                : round === 2
                  ? `Use ${lower} for a friend, family member or customer, then ask them what worked.`
                  : `Look back at your notes and practice. Write down what you can now do and what still feels hard.`,
          kind: round === 0 ? "learn" : "practise",
          hours: main,
          skill: name,
          output: step.output(lower),
        },
        {
          title: `Practise ${lower} on a real task`,
          detail: `Use what you learned this week on something real, at home, in a shop, at school or for a friend.`,
          kind: "practise",
          hours: extra,
          skill: name,
          output: "One finished practice piece",
        },
      ),
    };
  });

  const buildWeeks = [5, 6, 7, 8].map((week, i) => {
    const steps = [
      { title: "Project 1: plan and start", detail: `Pick a small, real task a ${role} would do, for someone you know. Write down the steps and what "good" looks like, then start.`, skill: skillFor(0), output: "A project plan and a first draft" },
      { title: "Project 1: finish and get feedback", detail: "Finish it, show it to the person it's for, and make one improvement from what they say.", skill: haveAt(0), output: "Project 1, improved after feedback" },
      { title: "Project 2: a different kind of task", detail: `Choose a second task that uses ${skillFor(1).toLowerCase()}, ideally solving a real problem for someone else. Plan it and build the first half.`, skill: skillFor(1), output: "The first half of project 2" },
      { title: "Project 2: finish and compare", detail: "Finish project 2, ask for feedback, and note what you did better than in project 1.", skill: haveAt(1), output: "Project 2, finished, with feedback" },
    ][i];
    return {
      week,
      focus: steps.title,
      tasks: pair(
        { ...steps, kind: i === 3 ? "share" : "build", hours: main },
        practise[i]
          ? { title: `Put ${practise[i].toLowerCase()} into practice`, detail: `You know about ${practise[i].toLowerCase()}; now use it on your own in this project and note what you did without help.`, kind: "practise", hours: extra, skill: practise[i], output: `A real example of ${practise[i].toLowerCase()} done on your own` }
          : { title: "Write down what you did", detail: "Take photos or screenshots and write a few lines about what you did and what you learned.", kind: "share", hours: extra, skill: steps.skill, output: "Photos and notes for your proof of work" },
      ),
    };
  });

  const titles = path.opportunities?.jobTitles ?? [];
  const readySteps = [
    { title: minor ? "Make a simple skills profile" : "Update your CV", detail: `List the skills you have and the ones you built, each with one example. Put your two projects at the top${!minor && titles.length ? `, and aim it at roles like ${titles.slice(0, 3).join(", ")}` : ""}.`, kind: "share", skill: haveAt(0), output: minor ? "A one-page skills profile" : "An updated CV" },
    { title: "Share your proof of work", detail: "Upload your project photos and notes to SkillBridge and show them to someone you trust.", kind: "share", skill: skillFor(0), output: "Your project saved as proof of work" },
    under16
      ? { title: "Practise talking about your skills", detail: "Practise explaining your projects and two skills out loud, as if to a teacher or club leader.", kind: "practise", skill: haveAt(1), output: "A short, confident description of your skills" }
      : { title: "Talk to people in this work", detail: `Practise explaining your projects, then ask two people who work ${titles.length ? `as a ${titles.slice(0, 2).join(" or ")}` : `in ${role}`} what helped them start.`, kind: "practise", skill: haveAt(1), output: "Two conversations and advice you can act on" },
    under16
      ? { title: "Show your work to a teacher or club leader", detail: "Ask a teacher, club leader or family member for feedback and ideas for what to try next.", kind: "share", skill: skillFor(1), output: "Ideas for your next project" }
      : { title: minor ? "Find one opportunity to try" : "Take your first step towards an opportunity", detail: minor ? "Find one club, free course or volunteering role in this area and ask how to join." : `Reach out about one opening or freelance job: ${path.entryRoutes[0] ?? "look for entry-level roles"}`, kind: "apply", skill: skillFor(1), output: minor ? "One opportunity lined up" : "One application or pitch sent" },
  ];
  const readyWeeks = [9, 10, 11, 12].map((week, i) => ({
    week,
    focus: readySteps[i].title,
    tasks: pair(
      { ...readySteps[i], kind: readySteps[i].kind as Task["kind"], hours: main },
      { title: `Keep practising ${skillFor(i + 2).toLowerCase()}`, detail: "Spend a little time each week keeping your new skill fresh.", kind: "practise", hours: extra, skill: skillFor(i + 2), output: "Steady practice" },
    ),
  }));

  return {
    intro: `This is a demo roadmap built from simple rules. It uses about ${h} hours a week to move you towards ${role}, starting with the skills to build. The full AI version gives a more personal plan.`,
    phases: [
      { phase: "learn", goal: "Build the essential skills this path needs.", successIndicators: ["You can explain the basics of each skill in your own words", "You've finished at least one practice piece for each skill"], milestone: `By day 30 you'll have practised ${gaps.slice(0, 2).map((g) => g.name.toLowerCase()).join(" and ") || "your key skills"}.`, weeks: learnWeeks as ModelRoadmap["phases"][number]["weeks"] },
      { phase: "build", goal: `Complete two small, practical ${role} projects.`, successIndicators: ["Someone who'd use your project has tried it and given feedback", "You've improved it based on that feedback"], milestone: "By day 60 you'll have two finished projects to show as proof of work.", weeks: buildWeeks as ModelRoadmap["phases"][number]["weeks"] },
      { phase: "ready", successIndicators: under16 ? ["Your skills profile has one example for each skill", "A teacher or family member has seen your work"] : ["Your profile or CV shows your project and skills", "You can talk about your project confidently", "You've taken one real step towards an opportunity"], goal: under16 ? "Share what you've done and plan your next step." : "Get ready for real opportunities.", milestone: under16 ? "By day 90 you'll have a skills profile and ideas for your next project." : "By day 90 you'll have a skills profile, proof of work and a first step taken.", weeks: readyWeeks },
    ],
  };
}
