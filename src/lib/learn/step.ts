import type { LearnStep } from "./schema";

type Check = [question: string, options: string[], answer: number, why: string];
/** One step: id, title, minutes, [lesson title, link], task, proof, quick question. */
export const from =
  (provider: string, kind: LearnStep["resource"]["kind"] = "lesson") =>
  (id: string, title: string, minutes: number, [lesson, url, note]: [string, string, string?], task: string, proof: string, [question, options, answer, why]: Check): LearnStep => ({
    id,
    title,
    minutes,
    resource: { title: lesson, provider, kind, url, ...(note ? { note } : {}) },
    task,
    proof,
    check: { question, options, answer, why },
  });
