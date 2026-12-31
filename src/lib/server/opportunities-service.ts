import "server-only";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb, schema } from "@/lib/db";
import type { ProfileRow } from "@/lib/db/schema";
import { matchOpportunities, type MatchedOpportunity } from "@/lib/opportunities/match";
import { loadListings, sampleProvider, type OpportunityProvider } from "@/lib/opportunities/providers";
import { latestCareers } from "./careers-service";
import { skillFromPath } from "@/lib/opportunities/own-skills";
import { finishedPaths, storedLearning } from "./learn-service";
import { profileView } from "./profile-view";

/** Listing sources. Add a real provider here; see docs/OPPORTUNITY-PROVIDERS.md. */
const providers: OpportunityProvider[] = [sampleProvider];
export const listings = () => loadListings(providers);

const savedSchema = z.array(z.string().max(80)).max(100);
/** Saved listing ids. Pass the ids that exist now to leave out listings that have gone. */
export const savedIds = (row: ProfileRow | null, known?: Set<string>) => {
  const parsed = savedSchema.safeParse(row?.savedOpportunities ?? []);
  return parsed.success ? parsed.data.filter((id) => !known || known.has(id)) : [];
};

export type OpportunitiesResult = {
  items: MatchedOpportunity[];
  saved: string[];
  basedOn: "careers" | "skills" | "interests" | "nothing";
  /** Skills the person said they already have. */
  have: string[];
  ageBand: string | null;
  /** True while any listing shown is sample data. */
  sample: boolean;
};

/** Match the sample listings to the person's career paths, skills, gaps, interests and age. */
export async function opportunitiesFor(row: ProfileRow | null): Promise<OpportunitiesResult> {
  if (!row) return { items: [], saved: [], have: [], basedOn: "nothing", ageBand: null, sample: true };
  const [careers, view, loaded] = await Promise.all([latestCareers(row.id), profileView(row), listings()]);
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
  const { have } = storedLearning(row);
  const learned = finishedPaths(row).map((id) => skillFromPath[id]).filter(Boolean);
  const skills = [...new Set([...(careers?.skills.filter((s) => s.type !== "inferred").map((s) => s.name) ?? []), ...have, ...learned])];
  const interests = [...view.experience.careerInterests.areas] as string[];
  const items = matchOpportunities({ paths, skills, interests, ageBand: view.about.ageBand }, loaded.items);
  return {
    items,
    saved: savedIds(row, new Set(loaded.items.map((o) => o.id))),
    have,
    basedOn: careers ? "careers" : skills.length ? "skills" : interests.length ? "interests" : "nothing",
    ageBand: view.about.ageBand,
    sample: loaded.sample,
  };
}

export async function setSaved(row: ProfileRow, id: string, saved: boolean): Promise<string[]> {
  const known = new Set((await listings()).items.map((o) => o.id));
  if (!known.has(id)) throw new Error("unknown");
  const set = new Set(savedIds(row, known));
  if (saved) set.add(id);
  else set.delete(id);
  const next = [...set];
  await (await getDb())
    .update(schema.profiles)
    .set({ savedOpportunities: next, updatedAt: new Date().toISOString() })
    .where(eq(schema.profiles.id, row.id));
  return next;
}
