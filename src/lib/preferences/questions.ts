/**
 * The SkillBridge work-preference questionnaire (Damilare's spec, Task 2). A reflection tool for
 * career guidance only: not a clinical or scientifically validated personality assessment.
 *
 * Eight statements, each rated 1 (strongly disagree) to 5 (strongly agree), each measuring one of
 * six dimensions. The dimensions are independent: someone can prefer both collaboration and
 * independence. Collaboration and flexibility get two statements each because each covers two
 * distinct ideas (working together and sharing ideas; coping with change and taking on new challenges).
 */

export const dimensions = {
  collaboration: {
    label: "Collaboration",
    measures: "How much you enjoy working with others, sharing ideas and being part of a team.",
    mayEnjoy: ["teaching", "human resources", "customer service"],
    suggests: "work involving teamwork, communication and contact with others",
  },
  independence: {
    label: "Independence",
    measures: "How much you like working alone, making your own decisions and finishing tasks without close supervision.",
    mayEnjoy: ["freelancing", "entrepreneurship", "independent projects"],
    suggests: "work with individual responsibility and your own decisions",
  },
  analytical: {
    label: "Analytical thinking",
    measures: "How much you enjoy examining information, spotting patterns and solving problems.",
    mayEnjoy: ["research", "accounting", "data analysis"],
    suggests: "work involving research, investigation and problem-solving",
  },
  creativity: {
    label: "Creativity",
    measures: "How much you enjoy coming up with new ideas, trying different approaches and finding creative solutions.",
    mayEnjoy: ["graphic design", "content creation", "digital marketing"],
    suggests: "work involving new ideas, design and creating things",
  },
  structure: {
    label: "Structure",
    measures: "How much you like organisation, clear instructions, routines and planned activities.",
    mayEnjoy: ["administration", "bookkeeping", "project coordination"],
    suggests: "work involving planning, organisation and steady routines",
  },
  flexibility: {
    label: "Flexibility",
    measures: "How comfortable you are with change, new challenges and adapting to different situations.",
    mayEnjoy: ["entrepreneurship", "event management", "fast-changing workplaces"],
    suggests: "work that changes often and asks you to adapt",
  },
} as const;

export type DimensionKey = keyof typeof dimensions;
export const dimensionKeys = Object.keys(dimensions) as DimensionKey[];

export const settings = {
  office: "A shared workplace with a team around me",
  remote: "Working from home or anywhere with internet",
  field: "Out and about: on site, travelling or with clients",
  mixed: "A mix that changes week to week",
} as const;

export type SettingKey = keyof typeof settings;

/** The five-point rating scale. */
export const ratingScale = [
  { value: 1, label: "Strongly disagree" },
  { value: 2, label: "Disagree" },
  { value: 3, label: "Neutral" },
  { value: 4, label: "Agree" },
  { value: 5, label: "Strongly agree" },
] as const;

export type RatingQuestion = { id: string; kind: "rating"; statement: string; dimension: DimensionKey };
type ChoiceQuestion = { id: "q_setting"; kind: "choice"; prompt: string };
export type Question = RatingQuestion | ChoiceQuestion;

/** The eight rated statements, in the order they are asked. */
export const ratingQuestions: RatingQuestion[] = [
  { id: "q_collab_1", kind: "rating", statement: "I enjoy working with other people as part of a team.", dimension: "collaboration" },
  { id: "q_indep_1", kind: "rating", statement: "I like making my own decisions and finishing tasks without someone checking on me.", dimension: "independence" },
  { id: "q_analytic_1", kind: "rating", statement: "I enjoy looking closely at information to spot patterns and solve problems.", dimension: "analytical" },
  { id: "q_creative_1", kind: "rating", statement: "I enjoy coming up with new ideas or different ways of doing things.", dimension: "creativity" },
  { id: "q_struct_1", kind: "rating", statement: "I work best with clear instructions, a routine and a plan.", dimension: "structure" },
  { id: "q_flex_1", kind: "rating", statement: "I'm comfortable when plans change at short notice.", dimension: "flexibility" },
  { id: "q_collab_2", kind: "rating", statement: "I like sharing ideas and deciding things together with others.", dimension: "collaboration" },
  { id: "q_flex_2", kind: "rating", statement: "I enjoy new challenges and adapting to different situations.", dimension: "flexibility" },
];

/** One extra multiple-choice question about setting, asked after the eight. Not part of the scores. */
export const settingQuestion: ChoiceQuestion = { id: "q_setting", kind: "choice", prompt: "Where do you picture yourself doing your best work?" };

export const questions: Question[] = [...ratingQuestions, settingQuestion];
