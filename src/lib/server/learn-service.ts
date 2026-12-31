import "server-only";
import { eq } from "drizzle-orm";
import { aboutSchema, canShareEvidence } from "@/lib/about/schema";
import { validatePublicLink } from "@/lib/connect/links";
import { getDb, schema } from "@/lib/db";
import type { ProfileRow } from "@/lib/db/schema";
import { findSkillPath, skillPaths } from "@/lib/learn/catalogue";
import { currentStep, planDays, type StepDays } from "@/lib/learn/plan";
import { findTrack, tracks, trackForCareer, trackSkills, type Track } from "@/lib/learn/tracks";
import { learningSchema, minutesOptions, STANDARD_MINUTES, type Learning, type LearnStep, type MinutesPerDay, type SkillPath, type StepDone, type StepProofInput, type Video } from "@/lib/learn/schema";
import { latestCareers } from "./careers-service";

export class LearnError extends Error {
  constructor(
    message: string,
    public readonly status = 400,
  ) {
    super(message);
  }
}

export const storedLearning = (row: Pick<ProfileRow, "learning"> | null): Learning => {
  const parsed = learningSchema.safeParse(row?.learning ?? {});
  return parsed.success ? parsed.data : learningSchema.parse({});
};

export type PathCard = {
  id: string;
  name: string;
  summary: string;
  steps: number;
  done: number;
  started: boolean;
  /** Learning days for each daily time. */
  days: Record<MinutesPerDay, number>;
  minutesPerDay: MinutesPerDay | null;
  /** A skill from the person's own career results that this path helps with. */
  suggestedFor: string | null;
};

export type StepView = Pick<LearnStep, "id" | "title" | "minutes"> & {
  days: StepDays;
  state: "done" | "current" | "locked";
  /** Left out while a step is locked. */
  open?: Pick<LearnStep, "resource" | "task" | "proof"> & {
    videos: Video[]; question: string; options: string[] };
  sent?: StepDone;
};

export type PathView = PathCard & Pick<SkillPath, "outcome" | "app"> & { plan: StepView[];
    canAddLink: boolean;
    /** Set when this skill is part of the person's roadmap: days are then counted from the start of the roadmap. */
    roadmap: { name: string; next: { id: string; name: string } | null } | null;
  };

const card = (path: SkillPath, learning: Learning, gaps: string[]): PathCard => {
  const mine = learning.skills[path.id];
  return {
    id: path.id,
    name: path.name,
    summary: path.summary,
    steps: path.steps.length,
    done: path.steps.filter((s) => mine?.done[s.id]).length,
    started: !!mine,
    days: Object.fromEntries(minutesOptions.map((m) => [m, planDays(path.steps, m).total])) as Record<MinutesPerDay, number>,
    minutesPerDay: mine ? learning.minutesPerDay : null,
    suggestedFor: gaps.find((g) => path.matches.test(g)) ?? null,
  };
};

const isFinished = (path: SkillPath, learning: Learning) => path.steps.every((s) => learning.skills[path.id]?.done[s.id]);

/** The first unfinished skill in a skill set, other than the one given. */
function nextSkill(track: Track, learning: Learning, except?: string) {
  const next = trackSkills(track).find((s) => s.id !== except && !isFinished(s, learning));
  return next ? { id: next.id, name: next.name } : null;
}

/** Skills to build, from the person's career paths. */
async function gapNames(row: ProfileRow | null): Promise<string[]> {
  if (!row) return [];
  const careers = await latestCareers(row.id);
  return careers?.careers.paths.flatMap((p) => p.gaps.map((g) => g.name)) ?? [];
}

/** Every skill path, with suggested ones first. */
export async function learnCards(row: ProfileRow | null): Promise<PathCard[]> {
  const [learning, gaps] = [storedLearning(row), await gapNames(row)];
  const cards = skillPaths.map((p) => card(p, learning, gaps));
  return cards.sort((a, b) => Number(b.started) - Number(a.started) || Number(!!b.suggestedFor) - Number(!!a.suggestedFor));
}

const canAddLink = (row: ProfileRow | null) => {
  const about = aboutSchema.safeParse(row?.about ?? {});
  return about.success && canShareEvidence(about.data);
};

export async function learnPath(row: ProfileRow | null, skillId: string): Promise<PathView | null> {
  const path = findSkillPath(skillId);
  if (!path) return null;
  const learning = storedLearning(row);
  const mine = learning.skills[path.id];
  const track = findTrack(learning.track);
  const inTrack = track?.skills.includes(path.id) ? track : null;
  const before = inTrack ? trackSkills(inTrack).slice(0, inTrack.skills.indexOf(path.id)).flatMap((s) => s.steps) : [];
  const days = planDays([...before, ...path.steps], learning.minutesPerDay).days.slice(before.length);
  const now = mine ? currentStep(path.steps, mine.done) : null;
  return {
    ...card(path, learning, await gapNames(row)),
    outcome: path.outcome,
    app: path.app,
    canAddLink: canAddLink(row),
    roadmap: inTrack ? { name: inTrack.name, next: nextSkill(inTrack, learning, path.id) } : null,
    plan: path.steps.map((s, i) => {
      const sent = mine?.done[s.id];
      const state = sent ? "done" : s.id === now?.id ? "current" : "locked";
      return {
        id: s.id,
        title: s.title,
        minutes: s.minutes,
        days: days[i],
        state,
        ...(state === "locked" ? {} : { open: { resource: s.resource, videos: s.videos ?? [], task: s.task, proof: s.proof, question: s.check.question, options: s.check.options } }),
        ...(sent ? { sent } : {}),
      };
    }),
  };
}

/** Change saved learning with the row locked, so two quick clicks can't overwrite each other. */
async function change(profileId: string, edit: (current: Learning) => Learning) {
  const db = await getDb();
  await db.transaction(async (tx) => {
    const [row] = await tx.select({ learning: schema.profiles.learning }).from(schema.profiles).where(eq(schema.profiles.id, profileId)).for("update");
    if (!row) throw new LearnError("We couldn't find your profile. Please refresh the page.", 409);
    await tx.update(schema.profiles).set({ learning: edit(storedLearning(row)), updatedAt: new Date().toISOString() }).where(eq(schema.profiles.id, profileId));
  });
}

/** Start a path, or change the daily time on one already started. Finished steps are always kept. */
export async function startPath(row: ProfileRow, skillId: string, minutesPerDay: MinutesPerDay) {
  if (!findSkillPath(skillId)) throw new LearnError("We don't have that skill yet.", 404);
  await change(row.id, (l) => ({ ...l, minutesPerDay, skills: withStarted(l.skills, [skillId]) }));
}

/** Mark skills as started without touching any that already are. */
const withStarted = (skills: Learning["skills"], ids: string[]): Learning["skills"] => ({
  ...Object.fromEntries(ids.map((id) => [id, { startedAt: new Date().toISOString(), done: {} }])),
  ...skills,
});

/** Choose a skill set, or change the daily time. Steps already finished in any skill still count. */
export async function chooseTrack(row: ProfileRow, trackId: string, minutesPerDay: MinutesPerDay) {
  const track = findTrack(trackId);
  if (!track) throw new LearnError("We don't have that skill set yet.", 404);
  await change(row.id, (l) => ({ ...l, track: track.id, minutesPerDay, skills: withStarted(l.skills, track.skills) }));
}

/**
 * Save what someone did for a step, which opens the next one. Steps open in order, and the quick question must
 * be right. This shows the work was sent in, not that anyone checked it, so it is never called verified.
 */
export async function sendProof(row: ProfileRow, input: StepProofInput) {
  const path = findSkillPath(input.skillId);
  const step = path?.steps.find((s) => s.id === input.stepId);
  if (!path || !step) throw new LearnError("We don't have that step.", 404);

  let link: string | null = null;
  if (input.link) {
    if (!canAddLink(row)) throw new LearnError("A parent or guardian needs to agree before you add links. You can still write about what you did.", 403);
    const checked = validatePublicLink("other", input.link);
    if ("error" in checked) throw new LearnError(checked.error, 422);
    link = checked.url;
  }

  await change(row.id, (l) => {
    const mine = l.skills[path.id];
    if (!mine) throw new LearnError("Start this skill first.", 409);
    if (!mine.done[step.id] && currentStep(path.steps, mine.done)?.id !== step.id) throw new LearnError("Finish the step before this one first.", 409);
    if (input.answer !== step.check.answer) throw new LearnError("That answer isn't right yet. Look at the lesson again and have another go.", 422);
    const done = { ...mine.done, [step.id]: { note: input.note, link, at: mine.done[step.id]?.at ?? new Date().toISOString() } };
    return { ...l, skills: { ...l.skills, [path.id]: { ...mine, done } } };
  });
  return { why: step.check.why };
}

export type TrackCard = Pick<Track, "id" | "name" | "summary" | "outcome" | "devices"> & {
  skills: Array<{ id: string; name: string }>;
  /** Learning days for each daily time. */
  days: Record<MinutesPerDay, number>;
  /** Days at the recommended daily time. */
  standardDays: number;
  /** One of the person's own career paths that this skill set leads to. */
  suggestedFor: string | null;
};

export type RoadmapSkill = {
  id: string;
  name: string;
  outcome: string;
  days: StepDays;
  steps: number;
  done: number;
  state: "done" | "current" | "next";
};

export type LearnRoadmap = Omit<TrackCard, "skills" | "suggestedFor"> & {
  minutesPerDay: MinutesPerDay;
  totalDays: number;
  steps: number;
  done: number;
  skills: RoadmapSkill[];
  /** What to do now, or null when everything is finished. */
  now: { skillId: string; skill: string; step: string; days: StepDays; minutes: number } | null;
};

const daysFor = (track: Track) => {
  const steps = trackSkills(track).flatMap((s) => s.steps);
  return Object.fromEntries(minutesOptions.map((m) => [m, planDays(steps, m).total])) as Record<MinutesPerDay, number>;
};

/** Every skill set, with ones that match the person's career paths first. */
export async function trackCards(row: ProfileRow | null): Promise<TrackCard[]> {
  const careers = row ? await latestCareers(row.id) : null;
  const titles = careers?.careers.paths.map((p) => p.title) ?? [];
  const cards = tracks.map((t) => {
    const days = daysFor(t);
    return {
      id: t.id,
      name: t.name,
      summary: t.summary,
      outcome: t.outcome,
      devices: t.devices,
      skills: trackSkills(t).map((s) => ({ id: s.id, name: s.name })),
      days,
      standardDays: days[STANDARD_MINUTES],
      suggestedFor: titles.find((title) => trackForCareer(title)?.id === t.id) ?? null,
    };
  });
  return cards.sort((a, b) => Number(!!b.suggestedFor) - Number(!!a.suggestedFor));
}

/** The person's roadmap: the skills in their skill set, in order, with the days each one takes. */
export function learnRoadmap(row: Pick<ProfileRow, "learning"> | null): LearnRoadmap | null {
  const learning = storedLearning(row);
  const track = findTrack(learning.track);
  if (!track) return null;
  const paths = trackSkills(track);
  const plan = planDays(paths.flatMap((p) => p.steps), learning.minutesPerDay);
  const doneIn = (p: SkillPath) => p.steps.filter((s) => learning.skills[p.id]?.done[s.id]).length;
  const next = nextSkill(track, learning);
  let offset = 0;
  let now: LearnRoadmap["now"] = null;
  const skills = paths.map((p): RoadmapSkill => {
    const days = plan.days.slice(offset, offset + p.steps.length);
    offset += p.steps.length;
    const step = p.id === next?.id ? currentStep(p.steps, learning.skills[p.id]?.done ?? {}) : null;
    if (step) now = { skillId: p.id, skill: p.name, step: step.title, days: days[p.steps.indexOf(step)], minutes: step.minutes };
    return {
      id: p.id,
      name: p.name,
      outcome: p.outcome,
      days: { from: days[0].from, to: days[days.length - 1].to },
      steps: p.steps.length,
      done: doneIn(p),
      state: isFinished(p, learning) ? "done" : p.id === next?.id ? "current" : "next",
    };
  });
  const days = daysFor(track);
  return {
    id: track.id,
    name: track.name,
    summary: track.summary,
    outcome: track.outcome,
    devices: track.devices,
    days,
    standardDays: days[STANDARD_MINUTES],
    minutesPerDay: learning.minutesPerDay,
    totalDays: plan.total,
    steps: skills.reduce((n, s) => n + s.steps, 0),
    done: skills.reduce((n, s) => n + s.done, 0),
    skills,
    now,
  };
}

/** For /roadmap?path=<career id>: the career's title and the skill set for it, if there is one yet. */
export async function careerMatch(row: ProfileRow | null, careerId: string | null) {
  if (!row || !careerId) return null;
  const title = (await latestCareers(row.id))?.careers.paths.find((p) => p.id === careerId)?.title;
  return title ? { title, trackId: trackForCareer(title)?.id ?? null } : null;
}

export async function setOwnSkills(row: ProfileRow, have: string[]) {
  await change(row.id, (l) => ({ ...l, have: [...new Set(have)] }));
}

/** Skill paths with every step finished. */
export const finishedPaths = (row: Pick<ProfileRow, "learning"> | null) => {
  const learning = storedLearning(row);
  return skillPaths.filter((p) => isFinished(p, learning)).map((p) => p.id);
};
