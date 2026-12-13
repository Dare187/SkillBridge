import { describe, expect, it, vi } from "vitest";
import { catalogue, opportunityGroups, groupOf } from "./catalogue";
import { filterOpportunities, locationsOf, noFilters } from "./filter";
import { matchOpportunities } from "./match";
import { loadListings, sampleProvider, type OpportunityProvider } from "./providers";

const base = catalogue.find((o) => o.id === "s-sales-assistant")!;
const real = (items: unknown[]): OpportunityProvider => ({ id: "acme", name: "Acme jobs", sample: false, list: async () => items });

describe("loading listings from providers", () => {
  it("loads the sample catalogue labelled as sample, with no application links", async () => {
    const loaded = await loadListings([sampleProvider], "2026-12-13");
    expect(loaded.items.length).toBe(catalogue.length);
    expect(loaded.dropped).toBe(0);
    expect(loaded.sample).toBe(true);
    for (const o of loaded.items) {
      expect(o.source).toEqual({ provider: "sample", sample: true });
      expect(o.applyUrl).toBeNull();
    }
    const withLink = { ...sampleProvider, list: async () => [{ ...base, applyUrl: "https://example.com/apply" }] };
    expect((await loadListings([withLink])).items[0].applyUrl).toBeNull();
  });

  it("checks real listings: prefixes ids, keeps safe https links, drops bad or expired ones", async () => {
    const loaded = await loadListings(
      [
        real([
          { ...base, id: "1", applyUrl: "https://jobs.example.com/1" },
          { ...base, id: "2", applyUrl: "http://jobs.example.com/2" }, // not https
          { ...base, id: "3", applyUrl: "https://localhost/3" }, // not public
          { ...base, id: "4", deadline: "2026-01-01" }, // expired
          { ...base, id: "5", title: "" }, // invalid
          { ...base, id: "1" }, // duplicate
          { ...base, id: "6", deadline: "2027-01-01", applyUrl: null },
        ]),
      ],
      "2026-12-13",
    );
    expect(loaded.items.map((o) => o.id)).toEqual(["acme-1", "acme-6"]);
    expect(loaded.items[0]).toMatchObject({ applyUrl: "https://jobs.example.com/1", source: { provider: "acme", sample: false } });
    expect(loaded.dropped).toBe(5);
    expect(loaded.sample).toBe(false);
  });

  it("keeps going when one provider fails", async () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const broken: OpportunityProvider = { id: "down", name: "Down", sample: false, list: async () => Promise.reject(new Error("offline")) };
    const loaded = await loadListings([broken, real([{ ...base, id: "9" }])]);
    expect(loaded.items.map((o) => o.id)).toEqual(["acme-9"]);
    spy.mockRestore();
  });
});

describe("opportunity coverage", () => {
  it("has every kind of opportunity on the checklist", () => {
    for (const g of opportunityGroups) expect(catalogue.some((o) => groupOf(o.type) === g.id)).toBe(true);
  });

  it("matches graduate programmes and scholarships to the right people", () => {
    const grad = matchOpportunities({ paths: [{ id: "t", title: "Teacher", area: "Education and training", gaps: ["Lesson planning"], skills: [] }], skills: ["Teaching"], interests: [], ageBand: "18-24" });
    expect(grad.some((o) => o.id === "s-grad-teaching")).toBe(true);
    const young = matchOpportunities({ paths: [{ id: "d", title: "Developer", area: "Technology and software", gaps: ["Coding"], skills: [] }], skills: [], interests: [], ageBand: "under-16" });
    expect(young.some((o) => o.id === "s-stem-scholarship")).toBe(true);
    expect(young.some((o) => o.type === "graduate" || o.type === "job" || o.type === "internship")).toBe(false);
  });
});

describe("search and filters", () => {
  const items = catalogue;
  it("searches every word across title, organisation, skills and place", () => {
    expect(filterOpportunities(items, { ...noFilters, query: "graphic lagos" }).every((o) => /graphic/i.test(JSON.stringify(o)) && /lagos/i.test(JSON.stringify(o)))).toBe(true);
    expect(filterOpportunities(items, { ...noFilters, query: "scholarship" }).every((o) => o.type === "scholarship")).toBe(true);
    expect(filterOpportunities(items, { ...noFilters, query: "zzzz" })).toEqual([]);
  });

  it("filters by group, format, location and saved, keeping order", () => {
    const community = filterOpportunities(items, { ...noFilters, group: "community" });
    expect(community.length).toBeGreaterThan(0);
    expect(community.every((o) => ["volunteer", "project", "church", "organisation", "community"].includes(o.type))).toBe(true);
    expect(filterOpportunities(items, { ...noFilters, format: "Remote" }).every((o) => o.format === "Remote")).toBe(true);
    expect(filterOpportunities(items, { ...noFilters, location: "Abuja" }).every((o) => o.location === "Abuja")).toBe(true);
    expect(filterOpportunities(items, { ...noFilters, group: "saved" }, new Set(["s-bookkeeping"])).map((o) => o.id)).toEqual(["s-bookkeeping"]);
    const all = filterOpportunities(items, noFilters);
    expect(all.map((o) => o.id)).toEqual(items.map((o) => o.id));
    expect(locationsOf(items)[0]).toBe("Lagos");
  });
});
