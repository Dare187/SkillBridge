import { z } from "zod";
import { validatePublicLink } from "@/lib/connect/links";
import { careerInterestAreas } from "@/lib/experience/sections";
import { catalogue, opportunityTypes, type Opportunity } from "./catalogue";

/**
 * Where listings come from. Today there is one provider, the built-in sample catalogue. A real provider
 * (a partner feed, a jobs board API, a curated sheet) implements `OpportunityProvider` and is added to
 * `providers` on the server. Every listing it returns is checked here before anyone sees it, so a bad or
 * unsafe listing is dropped rather than shown. See docs/OPPORTUNITY-PROVIDERS.md.
 */
export type OpportunityProvider = {
  /** Short, stable id, used to prefix listing ids (e.g. "acme-jobs"). */
  id: string;
  name: string;
  /** True for made-up demo listings. Sample listings are always labelled and never link anywhere. */
  sample: boolean;
  list(): Promise<unknown[]>;
};

const text = (min: number, max: number) => z.string().trim().min(min).max(max);

/** The shape every provider's listing must have. */
export const listingSchema = z.object({
  id: z.string().trim().regex(/^[a-z0-9][a-z0-9-]{0,60}$/i),
  type: z.enum(opportunityTypes),
  title: text(3, 120),
  org: text(2, 120),
  location: text(2, 80),
  format: z.enum(["Remote", "In person", "Hybrid"]),
  areas: z.array(z.enum(careerInterestAreas)).min(1).max(4),
  skills: z.array(text(2, 60)).min(1).max(8),
  minAge: z.enum(["any", "16+", "18+"]),
  commitment: text(2, 80),
  summary: text(10, 400),
  deadline: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
  applyUrl: z.string().max(600).nullable().optional(),
});

export const sampleProvider: OpportunityProvider = {
  id: "sample",
  name: "SkillBridge sample listings",
  sample: true,
  list: async () => catalogue,
};

export type LoadedListings = { items: Opportunity[]; dropped: number; sample: boolean };

/**
 * Load and check listings from every provider:
 * - listings that don't match the schema are dropped;
 * - real providers' ids are prefixed with the provider id so they can't clash;
 * - sample listings never carry an application link; real links must be public https addresses;
 * - listings whose deadline has passed are left out.
 */
export async function loadListings(list: OpportunityProvider[], today = new Date().toISOString().slice(0, 10)): Promise<LoadedListings> {
  const items: Opportunity[] = [];
  const ids = new Set<string>();
  let dropped = 0;
  for (const provider of list) {
    let raw: unknown[] = [];
    try {
      raw = await provider.list();
    } catch (error) {
      console.error(`[opportunities] provider ${provider.id} failed`, error);
      continue;
    }
    for (const r of raw) {
      const parsed = listingSchema.safeParse(r);
      if (!parsed.success) {
        dropped++;
        continue;
      }
      const o = parsed.data;
      const id = provider.sample ? o.id : `${provider.id}-${o.id}`;
      if (ids.has(id) || (o.deadline && o.deadline < today)) {
        dropped++;
        continue;
      }
      let applyUrl: string | null = null;
      if (!provider.sample && o.applyUrl) {
        const checked = validatePublicLink("other", o.applyUrl);
        if ("error" in checked || !checked.url.startsWith("https://")) {
          dropped++;
          continue;
        }
        applyUrl = checked.url;
      }
      ids.add(id);
      items.push({ ...o, id, deadline: o.deadline ?? null, applyUrl, source: { provider: provider.id, sample: provider.sample } });
    }
  }
  return { items, dropped, sample: items.some((o) => o.source?.sample !== false) };
}
