import { z } from "zod";
import { activityGroups, activityIds, followUpIndex, followUpShown, getActivity, type ActivityGroupId } from "./catalog";

export const NOTE_MAX = 300;

/**
 * Stored answers for Screen 3. Answers for activities that are no longer selected are kept
 * (so un-ticking and re-ticking a card doesn't lose work) but ignored by readiness and analysis.
 */
/**
 * "teaching.how" used to be the id of "How do you usually help?" and clashed with the shared
 * "How did you do it?" question. Answers saved under the old meaning are moved to "teaching.ways".
 */
const WAYS = new Set(["teaching", "mentoring", "giving-advice", "technical-support"]);
function migrate(value: unknown) {
  if (!value || typeof value !== "object") return value;
  const v = value as { answers?: Record<string, unknown> };
  const how = v.answers?.["teaching.how"];
  if (!Array.isArray(how) || !how.some((x) => WAYS.has(x))) return value;
  const ways = how.filter((x) => WAYS.has(x));
  const rest = how.filter((x) => !WAYS.has(x));
  const answers: Record<string, unknown> = { ...v.answers, "teaching.ways": (v.answers?.["teaching.ways"] as string[] | undefined) ?? ways };
  if (rest.length) answers["teaching.how"] = rest.slice(-1);
  else delete answers["teaching.how"];
  return { ...v, answers };
}

export const activityAnswersSchema = z.preprocess(migrate, z
  .object({
    selected: z.array(z.enum(activityIds)).max(activityIds.length).default([]),
    answers: z.record(z.string(), z.array(z.string()).max(10)).default({}),
    notes: z.record(z.string(), z.string().trim().max(NOTE_MAX, `Keep this under ${NOTE_MAX} characters`)).default({}),
    /** What the person typed under a group, for things the cards don't cover. */
    own: z.partialRecord(z.enum(activityGroups.map((g) => g.id) as [ActivityGroupId, ...ActivityGroupId[]]), z.string().trim().max(NOTE_MAX, `Keep this under ${NOTE_MAX} characters`)).optional(),
  })
  .superRefine((value, ctx) => {
    for (const [qid, picked] of Object.entries(value.answers)) {
      const entry = followUpIndex.get(qid);
      if (!entry) {
        ctx.addIssue({ code: "custom", path: ["answers", qid], message: "Unknown question" });
        continue;
      }
      const valid = new Set(entry.question.options.map((opt) => opt.id));
      if (picked.some((p) => !valid.has(p))) ctx.addIssue({ code: "custom", path: ["answers", qid], message: "Unknown option" });
      if (entry.question.kind === "single" && picked.length > 1) ctx.addIssue({ code: "custom", path: ["answers", qid], message: "Pick one option" });
    }
    for (const id of Object.keys(value.notes)) {
      if (!getActivity(id)?.notePrompt) ctx.addIssue({ code: "custom", path: ["notes", id], message: "Unknown note" });
    }
  }));

/** A plain-language pointer to the question a validation issue is about, for error messages. */
export function questionForIssue(path: string): string | null {
  const dot = path.indexOf(".");
  const kind = path.slice(0, dot);
  const id = dot > 0 ? path.slice(dot + 1) : "";
  if (kind === "answers" && id) {
    const entry = followUpIndex.get(id);
    return entry ? `${entry.activity.short}: “${entry.question.prompt}”` : null;
  }
  if (kind === "notes" && id) return `${getActivity(id)?.short ?? "Activity"}: your note`;
  if (kind === "own" && id) return `${activityGroups.find((g) => g.id === id)?.label ?? "Activities"}: in your own words`;
  return null;
}

export type ActivityAnswers = z.infer<typeof activityAnswersSchema>;

export function emptyActivityAnswers(): ActivityAnswers {
  return { selected: [], answers: {}, notes: {}, own: {} };
}

/** Human-readable evidence sources from the activity answers, for the AI and for showing evidence. */
export function activitySources(value: ActivityAnswers): Array<{ id: string; kind: "activity" | "answer" | "note"; label: string; text: string }> {
  const sources: Array<{ id: string; kind: "activity" | "answer" | "note"; label: string; text: string }> = [];
  for (const id of value.selected) {
    const activity = getActivity(id)!;
    sources.push({ id: `activity:${id}`, kind: "activity", label: "Selected activity", text: `${activity.label}.` });
    for (const q of activity.followUps) {
      const picked = value.answers[q.id];
      if (!picked?.length || !followUpShown(q, value.answers)) continue;
      const labels = q.options.filter((opt) => picked.includes(opt.id)).map((opt) => opt.label);
      sources.push({ id: `answer:${q.id}`, kind: "answer", label: `${activity.short}: follow-up answer`, text: `${q.prompt} ${labels.join(", ")}.` });
    }
    const note = value.notes[id]?.trim();
    if (note) sources.push({ id: `note:${id}`, kind: "note", label: `${activity.short}: your note`, text: note });
  }
  for (const group of activityGroups) {
    const text = value.own?.[group.id]?.trim();
    if (text) sources.push({ id: `own:${group.id}`, kind: "note", label: `${group.label}: in your own words`, text });
  }
  return sources;
}

/** Groups where the person typed something of their own. */
export function ownEntries(value: ActivityAnswers): number {
  return activityGroups.filter((g) => value.own?.[g.id]?.trim()).length;
}
