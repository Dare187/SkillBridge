import "server-only";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb, schema } from "@/lib/db";
import type { ProfileRow } from "@/lib/db/schema";
import { catalogue } from "@/lib/opportunities/catalogue";
import { matchOpportunities, type MatchedOpportunity } from "@/lib/opportunities/match";
import { latestCareers } from "./careers-service";
import { profileView } from "./profile-view";

const savedSchema = z.array(z.string().max(80)).max(100);
export const savedIds = (row: ProfileRow | null) => {
  const parsed = savedSchema.safeParse(row?.savedOpportunities ?? []);
  return parsed.success ? parsed.data.filter((id) => catalogue.some((o) => o.id === id)) : [];
};

export type OpportunitiesResult = {
  items: MatchedOpportunity[];
  saved: string[];
  basedOn: "careers" | "interests" | "nothing";
  ageBand: string | null;
};

/** Match the sample listings to the person's career paths, skills, gaps, interests and age. */
export async function opportunitiesFor(row: ProfileRow | null): Promise<OpportunitiesResult> {
  if (!row) return { items: [], saved: [], basedOn: "nothing", ageBand: null };
  const [careers, view] = await Promise.all([latestCareers(row.id), profileView(row)]);
  const names = new Map(careers?.skills.map((s) => [s.id, s.name]) ?? []);
  const paths =
    careers?.careers.paths.map((p) => ({
      id: p.id,
      title: p.title,
      area: p.area,
      gaps: p.gaps.map((g) => g.name),
      skills: p.matchedSkills.map((m) => names.get(m.skillId)).filter((n): n is string => !!n),
    })) ?? [];
  // Only skills the person has shown or told us about; AI guesses don't count.
  const skills = careers?.skills.filter((s) => s.type !== "inferred").map((s) => s.name) ?? [];
  const interests = [...view.experience.careerInterests.areas] as string[];
  const items = matchOpportunities({ paths, skills, interests, ageBand: view.about.ageBand });
  return { items, saved: savedIds(row), basedOn: careers ? "careers" : interests.length ? "interests" : "nothing", ageBand: view.about.ageBand };
}

export async function setSaved(row: ProfileRow, id: string, saved: boolean): Promise<string[]> {
  if (!catalogue.some((o) => o.id === id)) throw new Error("unknown");
  const set = new Set(savedIds(row));
  if (saved) set.add(id);
  else set.delete(id);
  const next = [...set];
  await (await getDb())
    .update(schema.profiles)
    .set({ savedOpportunities: next, updatedAt: new Date().toISOString() })
    .where(eq(schema.profiles.id, row.id));
  return next;
}
