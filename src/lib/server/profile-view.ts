import "server-only";
import { aboutSchema, emptyAbout, type About } from "@/lib/about/schema";
import { activityAnswersSchema, emptyActivityAnswers } from "@/lib/activities/schema";
import { linksSchema } from "@/lib/connect/links";
import { discoveryReadiness } from "@/lib/discovery/readiness";
import { emptyExperience, experienceSchema } from "@/lib/experience/schema";
import { preferenceAnswersSchema, scorePreferences } from "@/lib/preferences/scoring";
import type { ProfileRow } from "@/lib/db/schema";
import { listUploads } from "./uploads";

export function profileAbout(row: ProfileRow | null): About {
  const parsed = aboutSchema.safeParse(row?.about ?? {});
  return parsed.success ? parsed.data : emptyAbout();
}

/**
 * The client-facing view of a profile. Stored JSON is re-validated on the way out, so a
 * malformed or outdated record degrades to "not started" instead of breaking the page.
 */
export async function profileView(row: ProfileRow | null) {
  const exp = experienceSchema.safeParse(row?.experience ?? {});
  const experience = exp.success ? exp.data : emptyExperience();

  const act = activityAnswersSchema.safeParse(row?.activities ?? {});
  const activities = act.success ? act.data : emptyActivityAnswers();

  const lnk = linksSchema.safeParse(row?.links ?? { links: [] });
  const links = lnk.success ? lnk.data.links : [];

  const ans = preferenceAnswersSchema.safeParse(row?.preferenceAnswers);
  const preferences = ans.success ? { answers: ans.data, result: scorePreferences(ans.data) } : null;

  const about = profileAbout(row);

  return {
    about,
    experience,
    activities,
    links,
    uploads: row ? await listUploads(row.id) : [],
    readiness: discoveryReadiness(experience, activities, about),
    preferences,
  };
}

export type ProfileView = Awaited<ReturnType<typeof profileView>>;
