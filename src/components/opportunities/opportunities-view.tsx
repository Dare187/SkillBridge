"use client";

import { useCallback, useEffect, useState } from "react";
import { Bookmark, BookmarkCheck, MapPin, Clock } from "lucide-react";
import { api, ApiError } from "@/lib/api-client";
import { opportunityTypes, SAMPLE_NOTICE, typeInfo, type OpportunityType } from "@/lib/opportunities/catalogue";
import type { MatchedOpportunity } from "@/lib/opportunities/match";
import { cn } from "@/lib/cn";
import { Badge } from "@/components/ui/badge";
import { Button, ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ErrorState, LoadingState, Notice } from "@/components/ui/status";

type Response = { items: MatchedOpportunity[]; saved: string[]; basedOn: "careers" | "interests" | "nothing"; ageBand: string | null };
type Filter = OpportunityType | "all" | "saved";

const reasonTone = { path: "terracotta", builds: "gold", uses: "sage", interest: "neutral" } as const;

export function OpportunitiesView() {
  const [data, setData] = useState<Response | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>("all");
  const [format, setFormat] = useState<"any" | "Remote" | "In person" | "Hybrid">("any");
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

  if (loadError) return <ErrorState message={loadError} action={<Button onClick={load}>Try again</Button>} />;
  if (!data) return <LoadingState message="Loading…" />;

  const sampleBanner = (
    <Notice tone="gold" className="mb-8">
      <strong className="font-semibold">Sample listings.</strong> These opportunities are made up for the demo, so you
      can see how matching works. The organisations aren&rsquo;t real and there&rsquo;s nothing to apply to yet.
    </Notice>
  );

  if (data.basedOn === "nothing") {
    return (
      <div className="max-w-xl">
        {sampleBanner}
        <Notice>
          <p>First see your career paths, so we can match opportunities to your skills.</p>
          <ButtonLink href="/careers" className="mt-4">
            See my career paths
          </ButtonLink>
        </Notice>
      </div>
    );
  }

  const saved = new Set(data.saved);
  const counts = Object.fromEntries(opportunityTypes.map((t) => [t, data.items.filter((o) => o.type === t).length])) as Record<OpportunityType, number>;
  const shown = data.items
    .filter((o) => (filter === "all" ? true : filter === "saved" ? saved.has(o.id) : o.type === filter))
    .filter((o) => format === "any" || o.format === format);
  const tabs: Array<{ id: Filter; label: string; count: number }> = [
    { id: "all", label: "All", count: data.items.length },
    ...opportunityTypes.filter((t) => counts[t] > 0).map((t) => ({ id: t, label: typeInfo[t].plural, count: counts[t] })),
    { id: "saved", label: "Saved", count: data.items.filter((o) => saved.has(o.id)).length },
  ];

  return (
    <div>
      {sampleBanner}
      {data.basedOn === "interests" ? (
        <Notice className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <span>These are based on your interests only. See your career paths for better matches.</span>
          <ButtonLink href="/careers" variant="secondary">
            My career paths
          </ButtonLink>
        </Notice>
      ) : null}
      {data.ageBand === "under-16" ? (
        <Notice tone="sage" className="mb-8">
          We&rsquo;re showing training, mentors, communities and church groups that are open to your age. Jobs and internships will
          appear when you&rsquo;re older.
        </Notice>
      ) : data.ageBand === "16-17" ? (
        <Notice tone="sage" className="mb-8">
          We&rsquo;re showing opportunities open to 16 and 17 year olds, including supervised part-time work.
        </Notice>
      ) : null}

      <div role="tablist" aria-label="Filter opportunities" className="flex flex-wrap gap-2">
        {tabs.map((t) => (
          <button
            key={t.id}
            role="tab"
            type="button"
            aria-selected={filter === t.id}
            onClick={() => setFilter(t.id)}
            className={cn(
              "rounded-full border px-4 py-2 text-sm transition-colors",
              filter === t.id ? "border-espresso bg-espresso text-ivory" : "border-line bg-paper text-espresso-700 hover:border-taupe",
            )}
          >
            {t.label} <span className={cn("ml-1", filter === t.id ? "text-beige" : "text-muted")}>{t.count}</span>
          </button>
        ))}
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-2" role="group" aria-label="Where the work happens">
        <span className="text-xs text-muted">Where:</span>
        {(["any", "Remote", "In person", "Hybrid"] as const).map((f) => (
          <button
            key={f}
            type="button"
            aria-pressed={format === f}
            data-format-filter={f}
            onClick={() => setFormat(f)}
            className={cn(
              "rounded-full border px-3 py-1 text-xs transition-colors",
              format === f ? "border-terracotta-700 bg-terracotta-700 text-ivory" : "border-line bg-paper text-espresso-700 hover:border-taupe",
            )}
          >
            {f === "any" ? "Anywhere" : f}
          </button>
        ))}
      </div>
      {saveError ? <p role="alert" className="mt-4 text-sm text-danger">{saveError}</p> : null}

      {shown.length ? (
        <ul className="mt-8 grid gap-6 md:grid-cols-2">
          {shown.map((o) => {
            const isSaved = saved.has(o.id);
            return (
              <li key={o.id} data-opportunity={o.id} data-type={o.type}>
                <Card className="flex h-full flex-col p-6">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex flex-wrap gap-2">
                      <Badge tone="neutral">{typeInfo[o.type].label}</Badge>
                      <Badge tone="gold" title={SAMPLE_NOTICE}>
                        Sample
                      </Badge>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleSave(o.id, !isSaved)}
                      aria-pressed={isSaved}
                      aria-label={isSaved ? `Remove ${o.title} from saved` : `Save ${o.title}`}
                      className={cn("rounded-full p-2 transition-colors hover:bg-beige/60", isSaved ? "text-terracotta-700" : "text-muted")}
                    >
                      {isSaved ? <BookmarkCheck className="size-5" aria-hidden /> : <Bookmark className="size-5" aria-hidden />}
                    </button>
                  </div>
                  <h2 className="mt-4 font-display text-3xl leading-tight">{o.title}</h2>
                  <p className="mt-1 text-sm text-muted">{o.org} (fictional)</p>
                  <p className="mt-3 text-sm leading-relaxed text-espresso-700">{o.summary}</p>
                  <p className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
                    <span className="flex items-center gap-1">
                      <MapPin className="size-3.5" aria-hidden /> {o.location} · {o.format}
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock className="size-3.5" aria-hidden /> {o.commitment}
                    </span>
                  </p>
                  {o.skills.length ? (
                    <p className="mt-3 text-xs text-espresso-700">
                      <span className="font-semibold">Skills asked for:</span> {o.skills.join(", ")}
                    </p>
                  ) : null}
                  <p className="mt-2 text-xs text-muted" data-apply>
                    {o.deadline ? <>Closes {new Date(o.deadline + "T00:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })} · </> : <>No deadline listed · </>}
                    {o.applyUrl ? (
                      <a href={o.applyUrl} target="_blank" rel="noopener noreferrer" className="underline">
                        Apply on the organiser&rsquo;s site
                      </a>
                    ) : (
                      "Application link: not available for sample listings"
                    )}
                  </p>
                  <div className="mt-auto pt-5">
                    <p className="text-xs font-semibold uppercase tracking-[0.12em] text-espresso">Why it&rsquo;s here</p>
                    <ul className="mt-2 flex flex-wrap gap-2">
                      {o.reasons.map((r) => (
                        <li key={r.text}>
                          <Badge tone={reasonTone[r.kind]}>{r.text}</Badge>
                        </li>
                      ))}
                    </ul>
                  </div>
                </Card>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="mt-8 text-sm text-muted">
          {filter === "saved" ? "Nothing saved yet. Tap the bookmark on a listing to keep it here." : "Nothing here yet."}
        </p>
      )}

      <div className="mt-10 rounded-[var(--radius-card)] bg-espresso p-8 text-ivory sm:p-10">
        <p className="label-caps text-terracotta">When you&rsquo;re ready</p>
        <p className="mt-3 max-w-3xl text-lg leading-relaxed text-beige">
          Bring your proof of work. A short write-up and a photo of something you made say more than a list of skills.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <ButtonLink href="/proof-of-work" variant="inverse">
            My proof of work
          </ButtonLink>
          <ButtonLink href="/roadmap" variant="inverse">
            My roadmap
          </ButtonLink>
          <ButtonLink href="/report" variant="inverse">
            My career report
          </ButtonLink>
        </div>
      </div>
      <p className="mt-6 text-xs leading-relaxed text-muted">
        Matches come from your career paths, the skills you&rsquo;ve shown or told us about, and the skills you&rsquo;re
        building. They&rsquo;re suggestions, not a judgement of what you can do.
      </p>
    </div>
  );
}
