import "server-only";
import { eq } from "drizzle-orm";
import { aboutSchema, canShareEvidence } from "@/lib/about/schema";
import { validatePublicLink } from "@/lib/connect/links";
import { getDb, schema } from "@/lib/db";
import type { ProfileRow } from "@/lib/db/schema";
import { findSkillPath, skillPaths } from "@/lib/learn/catalogue";
import { currentStep, planDays, type StepDays } from "@/lib/learn/plan";
import { learningSchema, minutesOptions, type Learning, type LearnStep, type MinutesPerDay, type SkillPath, type StepDone, type StepProofInput } from "@/lib/learn/schema";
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
  return parsed.success ? parsed.data : {};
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
  open?: Pick<LearnStep, "resource" | "task" | "proof"> & { question: string; options: string[] };
  sent?: StepDone;
};

export type PathView = PathCard & Pick<SkillPath, "outcome" | "app"> & { plan: StepView[]; totalDays: number; canAddLink: boolean };

const card = (path: SkillPath, learning: Learning, gaps: string[]): PathCard => {
  const mine = learning[path.id];
  return {
    id: path.id,
    name: path.name,
    summary: path.summary,
    steps: path.steps.length,
    done: path.steps.filter((s) => mine?.done[s.id]).length,
    started: !!mine,
    days: Object.fromEntries(minutesOptions.map((m) => [m, planDays(path.steps, m).total])) as Record<MinutesPerDay, number>,
    minutesPerDay: mine?.minutesPerDay ?? null,
    suggestedFor: gaps.find((g) => path.matches.test(g)) ?? null,
  };
};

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
  const mine = learning[path.id];
  const plan = planDays(path.steps, mine?.minutesPerDay ?? 60);
  const now = mine ? currentStep(path.steps, mine.done) : null;
  return {
    ...card(path, learning, await gapNames(row)),
    outcome: path.outcome,
    app: path.app,
    totalDays: plan.total,
    canAddLink: canAddLink(row),
    plan: path.steps.map((s, i) => {
      const sent = mine?.done[s.id];
      const state = sent ? "done" : s.id === now?.id ? "current" : "locked";
      return {
        id: s.id,
        title: s.title,
        minutes: s.minutes,
        days: plan.days[i],
        state,
        ...(state === "locked" ? {} : { open: { resource: s.resource, task: s.task, proof: s.proof, question: s.check.question, options: s.check.options } }),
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
  await change(row.id, (l) => ({ ...l, [skillId]: { ...(l[skillId] ?? { startedAt: new Date().toISOString(), done: {} }), minutesPerDay } }));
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
    const mine = l[path.id];
    if (!mine) throw new LearnError("Start this skill first.", 409);
    if (!mine.done[step.id] && currentStep(path.steps, mine.done)?.id !== step.id) throw new LearnError("Finish the step before this one first.", 409);
    if (input.answer !== step.check.answer) throw new LearnError("That answer isn't right yet. Look at the lesson again and have another go.", 422);
    return { ...l, [path.id]: { ...mine, done: { ...mine.done, [step.id]: { note: input.note, link, at: mine.done[step.id]?.at ?? new Date().toISOString() } } } };
  });
  return { why: step.check.why };
}
