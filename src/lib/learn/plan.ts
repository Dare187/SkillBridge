import type { LearnStep } from "./schema";

export type StepDays = { from: number; to: number };

/**
 * Spread steps over learning days. Short steps share a day; a step longer than the daily time runs over
 * several. These are days of learning, not calendar dates, so missing a day never puts anyone behind.
 */
export function planDays(steps: Array<Pick<LearnStep, "minutes">>, minutesPerDay: number): { days: StepDays[]; total: number } {
  let day = 1;
  let used = 0;
  const days = steps.map(({ minutes }) => {
    if (used > 0 && used + minutes > minutesPerDay) {
      day += 1;
      used = 0;
    }
    const from = day;
    let left = minutes;
    while (used + left > minutesPerDay) {
      left -= minutesPerDay - used;
      day += 1;
      used = 0;
    }
    used += left;
    return { from, to: day };
  });
  return { days, total: steps.length ? day : 0 };
}

export const daysLabel = ({ from, to }: StepDays) => (from === to ? `Day ${from}` : `Days ${from}–${to}`);

/** The first step without proof, or null when every step is done. */
export const currentStep = <T extends { id: string }>(steps: T[], done: Record<string, unknown>): T | null => steps.find((s) => !done[s.id]) ?? null;
