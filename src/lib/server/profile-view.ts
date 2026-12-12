import "server-only";
import { emptyExperience, experienceReadiness, experienceSchema } from "@/lib/experience/schema";
import { preferenceAnswersSchema, scorePreferences } from "@/lib/preferences/scoring";
import type { ProfileRow } from "@/lib/db/schema";

/**
 * The client-facing view of a profile. Stored JSON is re-validated on the way out, so a
 * malformed or outdated record degrades to "not started" instead of breaking the page.
 */
export function profileView(row: ProfileRow | null) {
  const exp = experienceSchema.safeParse(row?.experience ?? {});
  const experience = exp.success ? exp.data : emptyExperience();

  const ans = preferenceAnswersSchema.safeParse(row?.preferenceAnswers);
  const preferences = ans.success ? { answers: ans.data, result: scorePreferences(ans.data) } : null;

  return {
    experience,
    readiness: experienceReadiness(experience),
    preferences,
  };
}

export type ProfileView = ReturnType<typeof profileView>;
