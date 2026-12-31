import { groupOf, typeInfo, type Opportunity, type OpportunityGroup } from "./catalogue";

export type Filters = {
  query: string;
  group: OpportunityGroup | "all" | "saved";
  format: "any" | Opportunity["format"];
  location: string;
};
export const noFilters: Filters = { query: "", group: "all", format: "any", location: "any" };

const haystack = (o: Opportunity) => [o.title, o.org, o.summary, o.location, o.commitment, typeInfo[o.type].label, ...o.skills, ...o.areas].join(" ").toLowerCase();

/** Search (every word must appear somewhere in the listing) and filters. Keeps the match order. */
export function filterOpportunities<T extends Opportunity>(items: T[], f: Filters, saved: Set<string> = new Set()): T[] {
  const terms = f.query.toLowerCase().split(/\s+/).filter(Boolean);
  return items.filter((o) => {
    if (f.group === "saved" ? !saved.has(o.id) : f.group !== "all" && groupOf(o.type) !== f.group) return false;
    if (f.format !== "any" && o.format !== f.format) return false;
    if (f.location !== "any" && o.location !== f.location) return false;
    if (terms.length) {
      const text = haystack(o);
      if (!terms.every((t) => text.includes(t))) return false;
    }
    return true;
  });
}

/** Locations to offer in the filter, most common first. */
export function locationsOf(items: Opportunity[]): string[] {
  const counts = new Map<string, number>();
  for (const o of items) counts.set(o.location, (counts.get(o.location) ?? 0) + 1);
  return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([l]) => l);
}

export const isFiltered = (f: Filters) => f.query.trim() !== "" || f.group !== "all" || f.format !== "any" || f.location !== "any";
