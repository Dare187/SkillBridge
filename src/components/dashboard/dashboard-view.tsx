"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Briefcase, CheckCircle2, Compass, Hammer, Map, Sparkles, SearchCheck } from "lucide-react";
import { api, ApiError } from "@/lib/api-client";
import { Badge } from "@/components/ui/badge";
import { Button, ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ErrorState, LoadingState, Notice } from "@/components/ui/status";

type Dashboard =
  | { started: false; mode: "live" | "demo" }
  | {
      started: true;
      mode: "live" | "demo";
      about: { name: string; location: string; situation: string | null; demo: boolean; ageBand: string | null };
      counts: {
        activities: number;
        skillsDiscovered: number;
        skillsConfirmed: number;
        skillsNeedingEvidence: number;
        projectsActive: number;
        projectsDone: number;
        projectsTotal: number;
        opportunitiesMatched: number;
        opportunitiesSaved: number;
      };
      skills: Array<{ id: string; name: string; confirmed: boolean; confidenceScore: number | null; type: string }>;
      preferences: string[] | null;
      careers: Array<{ id: string; title: string; suitability: number | null }> | null;
      careersMode: "live" | "demo" | null;
      roadmap: Array<{ id: string; pathTitle: string; total: number; done: number }>;
      next: { title: string; detail: string; href: string; cta: string };
    };

export function DashboardView() {
  const [data, setData] = useState<Dashboard | null>(null);
  const [error, setError] = useState<string | null>(null);
  const load = useCallback(async () => {
    setError(null);
    try {
      setData(await api<Dashboard>("/api/dashboard"));
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "We couldn't load your profile.");
    }
  }, []);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial data load
    void load();
  }, [load]);

  if (error) return <ErrorState message={error} action={<Button onClick={load}>Try again</Button>} />;
  if (!data) return <LoadingState message="Loading your profile…" />;

  if (!data.started) {
    return (
      <div className="max-w-2xl">
        <p className="label-caps text-terracotta-700">Dashboard</p>
        <h1 className="mt-3 font-display text-5xl leading-tight sm:text-6xl">Your SkillBridge Profile</h1>
        <p className="mt-5 text-lg leading-relaxed text-espresso-700">
          Nothing here yet. Start by telling us about yourself and the things you&rsquo;ve done, or try the demo journey with Tunde, a fictional graduate.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <ButtonLink href="/experience" size="lg">Discover My Skills</ButtonLink>
          <ButtonLink href="/demo" variant="secondary" size="lg">Try the demo journey</ButtonLink>
        </div>
      </div>
    );
  }

  const { counts, about, next } = data;
  const firstName = about.name.replace(/\s*\(demo\)\s*/i, "").split(" ")[0];
  const roadmap = data.roadmap[0] ?? null;
  const pct = roadmap && roadmap.total ? Math.round((roadmap.done / roadmap.total) * 100) : 0;

  return (
    <div>
      <p className="label-caps text-terracotta-700">Dashboard</p>
      <h1 className="mt-3 font-display text-5xl leading-tight sm:text-6xl">Your SkillBridge Profile</h1>
      <p className="mt-3 text-lg text-espresso-700">
        {firstName ? `Welcome back, ${firstName}.` : "Welcome back."}
        {about.location ? <span className="text-muted"> · {about.location}</span> : null}
      </p>
      {about.demo ? (
        <Notice tone="gold" className="mt-6">
          <strong className="font-semibold">Demonstration data.</strong> Tunde is fictional. His answers were prepared for the demo;
          every result below is produced by the app {data.mode === "live" ? "using the live AI model" : "using the prepared rule-based sample engine, because live AI isn't switched on here"}.
        </Notice>
      ) : null}

      <Card className="mt-8 flex flex-col gap-5 border-terracotta/40 bg-paper p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8" data-testid="dashboard-next">
        <div>
          <p className="label-caps text-terracotta-700">Next recommended action</p>
          <p className="mt-2 font-display text-3xl leading-tight">{next.title}</p>
          <p className="mt-2 text-sm text-espresso-700">{next.detail}</p>
        </div>
        <ButtonLink href={next.href} size="lg" className="shrink-0">
          {next.cta} <ArrowRight className="ml-2 size-4" aria-hidden />
        </ButtonLink>
      </Card>

      <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4" data-testid="dashboard-stats">
        <Stat icon={<Sparkles className="size-5" aria-hidden />} label="Skills discovered" value={counts.skillsDiscovered} href="/skills" />
        <Stat icon={<CheckCircle2 className="size-5" aria-hidden />} label="Skills you confirmed" value={counts.skillsConfirmed} href="/skills" />
        <Stat icon={<SearchCheck className="size-5" aria-hidden />} label="Skills needing more evidence" value={counts.skillsNeedingEvidence} href="/proof-of-work" note="Low confidence (under 40)" />
        <Stat icon={<Briefcase className="size-5" aria-hidden />} label="Matched opportunities" value={counts.opportunitiesMatched} href="/opportunities" note={counts.opportunitiesMatched ? "Sample listings" : undefined} />
      </ul>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <Panel title="Your skills" href="/skills" cta="Review skills">
          {data.skills.length ? (
            <ul className="flex flex-wrap gap-2">
              {data.skills.map((s) => (
                <li key={s.id}>
                  <Badge tone={s.confirmed ? "sage" : "neutral"}>
                    {s.name}
                    {s.confirmed ? " ✓" : ""}
                  </Badge>
                </li>
              ))}
            </ul>
          ) : (
            <Empty>No skills yet. {counts.activities ? "You're ready to discover them." : "Add a few activities first."}</Empty>
          )}
        </Panel>

        <Panel title="How you like to work" href="/preferences" cta={data.preferences ? "See details" : "Answer 8 questions"}>
          {data.preferences ? (
            data.preferences.length ? (
              <ul className="space-y-1 text-sm text-espresso-700">{data.preferences.map((p) => <li key={p}>{p}</li>)}</ul>
            ) : (
              <Empty>No strong leanings: you&rsquo;re comfortable with many ways of working.</Empty>
            )
          ) : (
            <Empty>Not answered yet.</Empty>
          )}
          <p className="mt-3 text-xs text-muted">Preferences, not a personality type. They never count as a skill.</p>
        </Panel>

        <Panel title="Recommended careers" href="/careers" cta={data.careers ? "Explore paths" : "See career paths"} icon={<Compass className="size-5" aria-hidden />}>
          {data.careers ? (
            <ul className="space-y-2">
              {data.careers.map((c) => (
                <li key={c.id} className="flex items-baseline justify-between gap-3 text-sm">
                  <span className="font-medium text-espresso">{c.title}</span>
                  {c.suitability !== null ? <span className="text-xs text-muted">Indicative fit {c.suitability}/100</span> : null}
                </li>
              ))}
            </ul>
          ) : (
            <Empty>Not generated yet.</Empty>
          )}
        </Panel>

        <Panel title="Learning progress" href="/roadmap" cta={roadmap ? "Open roadmap" : "Make a roadmap"} icon={<Map className="size-5" aria-hidden />}>
          {roadmap ? (
            <div>
              <p className="text-sm text-espresso-700">
                {roadmap.pathTitle}: {roadmap.done} of {roadmap.total} tasks done
              </p>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-beige" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Roadmap progress">
                <div className="h-full rounded-full bg-sage" style={{ width: `${pct}%` }} />
              </div>
            </div>
          ) : (
            <Empty>No roadmap yet.</Empty>
          )}
        </Panel>

        <Panel title="Proof-of-work projects" href="/proof-of-work" cta="My projects" icon={<Hammer className="size-5" aria-hidden />}>
          {counts.projectsTotal ? (
            <p className="text-sm text-espresso-700">
              {counts.projectsActive} in progress · {counts.projectsDone} completed · {counts.projectsTotal} suggested
            </p>
          ) : (
            <Empty>No projects suggested yet.</Empty>
          )}
        </Panel>

        <Panel title="Opportunities" href="/opportunities" cta="See opportunities" icon={<Briefcase className="size-5" aria-hidden />}>
          <p className="text-sm text-espresso-700">
            {counts.opportunitiesMatched} matched · {counts.opportunitiesSaved} saved
          </p>
          <p className="mt-2 text-xs text-muted">All listings are fictional samples until real listings are connected.</p>
        </Panel>
      </div>
    </div>
  );
}

function Stat({ icon, label, value, href, note }: { icon: React.ReactNode; label: string; value: number; href: string; note?: string }) {
  return (
    <li>
      <Link href={href} className="block h-full rounded-[var(--radius-card)] border border-line bg-paper p-5 transition-colors hover:border-taupe">
        <span className="text-terracotta-700">{icon}</span>
        <p className="mt-3 font-display text-4xl">{value}</p>
        <p className="mt-1 text-sm text-espresso-700">{label}</p>
        {note ? <p className="mt-1 text-xs text-muted">{note}</p> : null}
      </Link>
    </li>
  );
}

function Panel({ title, href, cta, icon, children }: { title: string; href: string; cta: string; icon?: React.ReactNode; children: React.ReactNode }) {
  return (
    <Card className="flex flex-col p-6">
      <div className="flex items-center gap-2">
        {icon ? <span className="text-terracotta-700">{icon}</span> : null}
        <h2 className="font-display text-2xl">{title}</h2>
      </div>
      <div className="mt-4 flex-1">{children}</div>
      <Link href={href} className="mt-5 inline-flex items-center gap-1 text-sm font-medium text-terracotta-700 hover:underline">
        {cta} <ArrowRight className="size-4" aria-hidden />
      </Link>
    </Card>
  );
}

function Empty({ children }: { children: React.ReactNode }) {
  return <p className="text-sm text-muted">{children}</p>;
}
