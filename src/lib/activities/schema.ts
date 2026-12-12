import { z } from "zod";
import { activityIds, followUpIndex, followUpShown, getActivity } from "./catalog";

export const NOTE_MAX = 300;

/**
 * Stored answers for Screen 3. Answers for activities that are no longer selected are kept
 * (so un-ticking and re-ticking a card doesn't lose work) but ignored by readiness and analysis.
 */
export const activityAnswersSchema = z
  .object({
    selected: z.array(z.enum(activityIds)).max(activityIds.length).default([]),
    answers: z.record(z.string(), z.array(z.string()).max(10)).default({}),
    notes: z.record(z.string(), z.string().trim().max(NOTE_MAX, `Keep this under ${NOTE_MAX} characters`)).default({}),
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
  });

export type ActivityAnswers = z.infer<typeof activityAnswersSchema>;

export function emptyActivityAnswers(): ActivityAnswers {
  return { selected: [], answers: {}, notes: {} };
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
  return sources;
}
