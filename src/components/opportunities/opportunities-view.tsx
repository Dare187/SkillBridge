"use client";

import { useCallback, useEffect, useState } from "react";
import { Bookmark, BookmarkCheck, Check, Clock, MapPin, Search, X } from "lucide-react";
import { api, ApiError } from "@/lib/api-client";
import { groupOf, opportunityGroups, SAMPLE_NOTICE, typeInfo } from "@/lib/opportunities/catalogue";
import { filterOpportunities, isFiltered, locationsOf, noFilters, type Filters } from "@/lib/opportunities/filter";
import type { MatchedOpportunity } from "@/lib/opportunities/match";
import { cn } from "@/lib/cn";
import { Badge } from "@/components/ui/badge";
import { Button, ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ErrorState, LoadingState, Notice } from "@/components/ui/status";
import { OwnSkillsForm } from "./own-skills-form";

type Response = { items: MatchedOpportunity[]; saved: string[]; basedOn: "careers" | "skills" | "interests" | "nothing"; have: string[]; ageBand: string | null; sample: boolean };

const selectClass = "min-w-0 rounded-[var(--radius-control)] border border-line-strong bg-paper px-3 py-2 text-sm text-espresso focus:border-terracotta focus:outline-none";

export function OpportunitiesView() {
  const [data, setData] = useState<Response | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [filters, setFilters] = useState<Filters>(noFilters);
  const [editing, setEditing] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoadError(null);
    try {
      setData(await api<Response>("/api/opportunities"));
    } catch (e) {
      setLoadError(e instanceof ApiError ? e.message : "We couldn't load opportunities.");
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial data load
    void load();
  }, [load]);

  async function toggleSave(id: string, saved: boolean) {
    if (!data) return;
    const previous = data.saved;
    setData({ ...data, saved: saved ? [...previous, id] : previous.filter((s) => s !== id) });
    setSaveError(null);
    try {
      const res = await api<{ saved: string[] }>("/api/opportunities/saved", { method: "PUT", body: { id, saved } });
      setData((d) => (d ? { ...d, saved: res.saved } : d));
    } catch (e) {
      setData((d) => (d ? { ...d, saved: previous } : d));
      setSaveError(e instanceof ApiError ? e.message : "That didn't save. Please try again.");
    }
  }

  const set = (patch: Partial<Filters>) => setFilters((f) => ({ ...f, ...patch }));

  if (loadError) return <ErrorState message={loadError} action={<Button onClick={load}>Try again</Button>} />;
  if (!data) return <LoadingState message="Loading…" />;

  const sampleBanner = data.sample ? (
    <Notice tone="gold" className="mb-6">
      <strong className="font-semibold">Sample listings.</strong> These are made up to show how matching works. The organisations
      aren&rsquo;t real and there&rsquo;s nothing to apply to yet.
    </Notice>
  ) : null;

  if (data.basedOn === "nothing") {
    return (
      <div>
        {sampleBanner}
        <OwnSkillsForm<Response> initial={data.have} ageBand={data.ageBand} onSaved={setData} />
        <p className="text-sm text-espresso-700">
          Not sure what your skills are?{" "}
          <a href="/experience" className="font-semibold text-terracotta-700 underline underline-offset-4">
            Discover them first
          </a>
        </p>
      </div>
    );
  }

  const saved = new Set(data.saved);
  const shown = filterOpportunities(data.items, filters, saved);
  const groups = [
    { id: "all" as const, label: "All", count: data.items.length },
    ...opportunityGroups.map((g) => ({ id: g.id, label: g.label, count: data.items.filter((o) => groupOf(o.type) === g.id).length })).filter((g) => g.count > 0),
    { id: "saved" as const, label: "Saved", count: data.items.filter((o) => saved.has(o.id)).length },
  ];
  const locations = locationsOf(data.items);

  return (
    <div>
      {sampleBanner}
      {editing ? (
        <OwnSkillsForm<Response>
          initial={data.have}
          ageBand={data.ageBand}
          onSaved={(d) => {
            setData(d);
            setEditing(false);
          }}
          onCancel={() => setEditing(false)}
        />
      ) : (
        <p className="mb-6 text-sm text-espresso-700">
          {data.have.length ? <>Your skills: {data.have.join(", ")}. </> : null}
          <button type="button" onClick={() => setEditing(true)} className="font-semibold text-terracotta-700 underline underline-offset-4">
            {data.have.length ? "Change my skills" : "Add skills I already have"}
          </button>
        </p>
      )}
      {data.basedOn === "interests" ? (
        <Notice className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <span>Based on your interests only. See your career paths for better matches.</span>
          <ButtonLink href="/careers" variant="secondary">
            My career paths
          </ButtonLink>
        </Notice>
      ) : null}
      {data.ageBand === "under-16" ? (
        <Notice tone="sage" className="mb-6">
          Showing training, scholarships, mentors and groups open to your age. Jobs and internships appear when you&rsquo;re older.
        </Notice>
      ) : data.ageBand === "16-17" ? (
        <Notice tone="sage" className="mb-6">Showing opportunities open to 16 and 17 year olds, including supervised part-time work.</Notice>
      ) : null}

      <div className="rounded-[var(--radius-card)] bg-espresso p-6 text-ivory sm:p-8">
        <p className="label-caps text-terracotta">Matched to you</p>
        <p data-testid="match-count" className="mt-2 font-display text-3xl text-ivory sm:text-4xl">
          {data.items.length} {data.items.length === 1 ? "opportunity" : "opportunities"} for you
        </p>
        <p className="mt-2 text-sm text-beige">Best matches first. Each one says why it&rsquo;s here.</p>
      </div>

      <div className="mt-6 space-y-4">
        <label className="relative block">
          <span className="sr-only">Search opportunities</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden />
          <input
            type="search"
            data-testid="opportunity-search"
            value={filters.query}
            onChange={(e) => set({ query: e.target.value })}
            placeholder="Search by role, skill, place or organisation"
            className="w-full rounded-[var(--radius-control)] border border-line-strong bg-paper py-3 pl-10 pr-3 text-sm text-espresso placeholder:text-muted focus:border-terracotta focus:outline-none"
          />
        </label>

        <div role="tablist" aria-label="Type of opportunity" className="flex flex-wrap gap-2">
          {groups.map((g) => (
            <button
              key={g.id}
              role="tab"
              type="button"
              data-group={g.id}
              aria-selected={filters.group === g.id}
              onClick={() => set({ group: g.id })}
              className={cn(
                "rounded-full border px-3 py-1.5 text-sm transition-colors sm:px-4 sm:py-2",
                filters.group === g.id ? "border-espresso bg-espresso text-ivory" : "border-line bg-paper text-espresso-700 hover:border-taupe",
              )}
            >
              {g.label} <span className={cn("ml-1", filters.group === g.id ? "text-beige" : "text-muted")}>{g.count}</span>
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="flex min-w-0 items-center gap-2 text-xs text-muted">
            Where
            <select data-testid="format-filter" value={filters.format} onChange={(e) => set({ format: e.target.value as Filters["format"] })} className={selectClass}>
              <option value="any">Any way</option>
              <option value="Remote">Remote</option>
              <option value="In person">In person</option>
              <option value="Hybrid">Hybrid</option>
            </select>
          </label>
          <label className="flex min-w-0 items-center gap-2 text-xs text-muted">
            Location
            <select data-testid="location-filter" value={filters.location} onChange={(e) => set({ location: e.target.value })} className={cn(selectClass, "max-w-[11rem]")}>
              <option value="any">Anywhere</option>
              {locations.map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
            </select>
          </label>
          {isFiltered(filters) ? (
            <button type="button" onClick={() => setFilters(noFilters)} className="inline-flex items-center gap-1 text-sm font-semibold text-terracotta-700 underline-offset-4 hover:underline">
              <X className="size-4" aria-hidden /> Clear
            </button>
          ) : null}
        </div>
        <p role="status" aria-live="polite" data-testid="shown-count" className="text-sm text-muted">
          Showing {shown.length} of {data.items.length}
        </p>
      </div>
      {saveError ? <p role="alert" className="mt-4 text-sm text-danger">{saveError}</p> : null}

      {shown.length ? (
        <ul className="mt-4 grid gap-5 md:grid-cols-2">
          {shown.map((o) => (
            <li key={o.id} data-opportunity={o.id} data-type={o.type}>
              <OpportunityCard o={o} isSaved={saved.has(o.id)} onSave={toggleSave} />
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-6 text-sm text-muted">
          {filters.group === "saved" && !isFiltered({ ...filters, group: "all" })
            ? "Nothing saved yet. Tap the bookmark on a listing to keep it here."
            : "Nothing matches these filters. Try fewer words or clear the filters."}
        </p>
      )}

      <div className="mt-10 rounded-[var(--radius-card)] bg-terracotta-deep p-6 text-ivory sm:p-8">
        <p className="font-display text-2xl sm:text-3xl">Bring your proof of work.</p>
        <p className="mt-1 text-sm text-beige">A short write-up and a photo of something you made say more than a list of skills.</p>
        <div className="mt-5 flex flex-wrap gap-3">
          <ButtonLink href="/proof-of-work" variant="inverse">
            My proof of work
          </ButtonLink>
          <ButtonLink href="/report" variant="inverse">
            My career report
          </ButtonLink>
        </div>
      </div>
      <p className="mt-4 text-xs leading-relaxed text-muted">
        Matches come from your career paths, the skills you&rsquo;ve shown or told us about, and the skills you&rsquo;re building.
        They&rsquo;re suggestions, not a judgement of what you can do.
      </p>
    </div>
  );
}

function OpportunityCard({ o, isSaved, onSave }: { o: MatchedOpportunity; isSaved: boolean; onSave: (id: string, saved: boolean) => void }) {
  const [open, setOpen] = useState(false);
  const sample = o.source?.sample !== false;
  return (
    <Card className="flex h-full flex-col p-5 sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <Badge tone="neutral">{typeInfo[o.type].label}</Badge>
          {sample ? (
            <Badge tone="gold" title={SAMPLE_NOTICE} data-sample>
              Sample
            </Badge>
          ) : null}
        </div>
        <button
          type="button"
          onClick={() => onSave(o.id, !isSaved)}
          aria-pressed={isSaved}
          aria-label={isSaved ? `Remove ${o.title} from saved` : `Save ${o.title}`}
          className={cn("-m-1 rounded-full p-2 transition-colors hover:bg-beige/60", isSaved ? "text-terracotta-700" : "text-muted")}
        >
          {isSaved ? <BookmarkCheck className="size-5" aria-hidden /> : <Bookmark className="size-5" aria-hidden />}
        </button>
      </div>
      <h2 className="mt-3 font-display text-2xl leading-tight sm:text-3xl">{o.title}</h2>
      <p className="mt-1 text-sm text-muted">
        {o.org}
        {sample ? " (fictional)" : ""}
      </p>
      <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
        <span className="flex items-center gap-1">
          <MapPin className="size-3.5" aria-hidden /> {o.location} · {o.format}
        </span>
        <span className="flex items-center gap-1">
          <Clock className="size-3.5" aria-hidden /> {o.commitment}
        </span>
      </p>
      <p className="mt-3 text-sm leading-relaxed text-espresso-700">{o.summary}</p>

      <div className="mt-4 rounded-[var(--radius-control)] bg-ivory p-3" data-testid="why-match">
        <p className="text-xs font-semibold text-espresso">Why it matches you</p>
        <ul className="mt-1 space-y-1">
          {o.reasons.map((r) => (
            <li key={r.text} className="flex items-start gap-2 text-sm text-espresso-700">
              <Check className="mt-0.5 size-4 shrink-0 text-sage-700" aria-hidden />
              <span>{r.text}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-auto pt-4">
        <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} className="text-sm font-semibold text-terracotta-700 underline-offset-4 hover:underline">
          {open ? "Hide details" : "Show details"}
        </button>
        {open ? (
          <div className="mt-2 space-y-2 text-xs text-espresso-700">
            <p>
              <span className="font-semibold">Skills asked for:</span> {o.skills.join(", ")}
            </p>
            <p data-apply>
              {o.deadline ? <>Closes {new Date(o.deadline + "T00:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })} · </> : <>No deadline listed · </>}
              {o.applyUrl && !sample ? (
                <a href={o.applyUrl} target="_blank" rel="noopener noreferrer nofollow" className="underline">
                  Apply on the organiser&rsquo;s site
                </a>
              ) : (
                "No application link: this is a sample listing"
              )}
            </p>
          </div>
        ) : null}
      </div>
    </Card>
  );
}
