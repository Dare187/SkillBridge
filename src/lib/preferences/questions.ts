/**
 * The SkillBridge work-preference check. A reflection tool for career guidance only:
 * not a clinical or scientifically validated personality assessment.
 *
 * Scale questions ask the person to place themselves between two statements.
 * Answers run from -2 (fully statement A) to +2 (fully statement B).
 */

export const dimensions = {
  teamwork: { label: "Working with others", low: "Collaborative", high: "Independent" },
  thinking: { label: "Approach to problems", low: "Analytical", high: "Creative" },
  structure: { label: "Structure", low: "Structured", high: "Flexible" },
  focus: { label: "Main focus", low: "People-oriented", high: "Task-oriented" },
  pace: { label: "Pace", low: "Fast and varied", high: "Steady and predictable" },
} as const;

export type DimensionKey = keyof typeof dimensions;

export const settings = {
  office: "A shared workplace with a team around me",
  remote: "Working from home or anywhere with internet",
  field: "Out and about: on site, travelling or with clients",
  mixed: "A mix that changes week to week",
} as const;

export type SettingKey = keyof typeof settings;

type ScaleQuestion = {
  id: string;
  kind: "scale";
  prompt: string;
  a: string;
  b: string;
  dimension: DimensionKey;
  /** If true, statement A describes the dimension's "high" pole. */
  reversed?: boolean;
};

type ChoiceQuestion = { id: "q_setting"; kind: "choice"; prompt: string };

export type Question = ScaleQuestion | ChoiceQuestion;

export const questions: Question[] = [
  {
    id: "q_team_1",
    kind: "scale",
    prompt: "You have a big task to finish this week. You'd rather…",
    a: "Split it up and work through it with a team",
    b: "Own it yourself and get on with it quietly",
    dimension: "teamwork",
  },
  {
    id: "q_think_1",
    kind: "scale",
    prompt: "When you hit a problem, your first move is usually to…",
    a: "Gather the facts and work through them step by step",
    b: "Try out a few fresh ideas and see what sticks",
    dimension: "thinking",
  },
  {
    id: "q_structure_1",
    kind: "scale",
    prompt: "Your ideal workday looks like…",
    a: "A clear plan, set tasks and known deadlines",
    b: "Room to decide what to do and when as things come up",
    dimension: "structure",
  },
  {
    id: "q_focus_1",
    kind: "scale",
    prompt: "At the end of a good day, you feel best about…",
    a: "Someone you helped, taught or connected with",
    b: "Something you built, fixed or finished",
    dimension: "focus",
  },
  {
    id: "q_setting",
    kind: "choice",
    prompt: "Where do you picture yourself doing your best work?",
  },
  {
    id: "q_team_2",
    kind: "scale",
    prompt: "In a group project, you usually…",
    a: "Prefer to take one part and deliver it on your own",
    b: "Enjoy brainstorming and deciding things together",
    dimension: "teamwork",
    reversed: true,
  },
  {
    id: "q_think_2",
    kind: "scale",
    prompt: "Which kind of task sounds more satisfying?",
    a: "Designing something new: a look, a story, a campaign",
    b: "Finding the pattern in messy information",
    dimension: "thinking",
    reversed: true,
  },
  {
    id: "q_structure_2",
    kind: "scale",
    prompt: "When plans change at the last minute, you…",
    a: "Adapt easily, and might even enjoy it",
    b: "Prefer to stick to what was agreed",
    dimension: "structure",
    reversed: true,
  },
  {
    id: "q_focus_2",
    kind: "scale",
    prompt: "Which would you rather spend most of your day doing?",
    a: "Getting deep into a piece of work with few interruptions",
    b: "Talking with customers, colleagues or the public",
    dimension: "focus",
    reversed: true,
  },
  {
    id: "q_pace",
    kind: "scale",
    prompt: "The pace that suits you best is…",
    a: "Fast, busy and different every day",
    b: "Steady, with time to do things properly",
    dimension: "pace",
  },
];
