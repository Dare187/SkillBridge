"use client";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { ArrowRight, Briefcase, Check, Compass, Hammer, Map, Sparkles, UserRound, type LucideIcon } from "lucide-react";
import { api, ApiError } from "@/lib/api-client";
import { cn } from "@/lib/cn";
import { appNav } from "@/components/layout/nav";
import { Badge } from "@/components/ui/badge";
import { Button, ButtonLink } from "@/components/ui/button";
import { Card, Eyebrow } from "@/components/ui/card";
import { ErrorState, LoadingState, Notice } from "@/components/ui/status";
import { COMPLETION_NOTE, completionLabel } from "@/lib/dashboard/summary";
import { SAMPLE_NOTICE } from "@/lib/opportunities/catalogue";

type ProofStatus = "not-started" | "in-progress" | "done";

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
        skillsAwaiting: number;
        skillsNeedingEvidence: number;
        projectsActive: number;
        projectsDone: number;
        projectsTotal: number;
        opportunitiesMatched: number;
        opportunitiesSaved: number;
      };
      skills: Array<{ id: string; name: string; confirmed: boolean; confidenceScore: number | null; type: string }>;
      preferences: string[] | null;
      careers: Array<{ id: string; title: string; suitability: number | null; why: string }> | null;
      careersMode: "live" | "demo" | null;
      roadmap: Array<{ id: string; pathTitle: string; total: number; done: number }>;
      roadmapFocus: {
        phase: { id: string; label: string; days: string } | null;
        nextTask: { id: string; title: string; week: number; hours: number; kind: string } | null;
      } | null;
      next: { title: string; detail: string; href: string; cta: string };
      completion: Array<{ id: string; label: string; done: boolean; href: string }>;
      encouragement: string;
      projects: Array<{ id: string; title: string; level: string; hours: number; status: ProofStatus }>;
      opportunities: Array<{ id: string; type: string; typeLabel: string; title: string; org: string; location: string; format: string; reason: string | null; sample: true }>;
    };

type Started = Extract<Dashboard, { started: true }>;

/** Greeting by the visitor's own clock. Rendered only in the browser, after the data loads. */
function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}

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
  if (!data.started) return <NewVisitor />;
  return <StartedDashboard data={data} />;
}

/* ---------- New visitor: nothing saved yet ---------- */

function NewVisitor() {
  return (
    <div className="space-y-10">
      <div className="grid gap-8 lg:grid-cols-[1.35fr_1fr] lg:items-center">
        <div>
          <Eyebrow>Dashboard</Eyebrow>
          <h1 className="mt-4 text-display-lg">Welcome to SkillBridge.</h1>
          <p className="mt-4 max-w-xl text-lg leading-relaxed text-espresso-700">
            Nothing here yet. Start by telling us about yourself and the things you&rsquo;ve done, or try the demo journey with Tunde, a fictional graduate.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <ButtonLink href="/experience" size="lg">
              Discover My Skills
            </ButtonLink>
            <ButtonLink href="/demo" variant="secondary" size="lg">
              Try the demo journey
            </ButtonLink>
          </div>
        </div>
        <Card className="p-6 sm:p-7">
          <div className="flex items-center gap-5">
            <CompletionRing done={0} total={8} />
            <div>
              <p className="font-display text-2xl">Journey progress</p>
              <p className="mt-1 text-sm text-muted">{completionLabel(0, 8)}</p>
            </div>
          </div>
          <p className="mt-5 border-t border-line pt-5 text-sm leading-relaxed text-espresso-700">
            {COMPLETION_NOTE} Your skills, career paths, roadmap and projects will appear here as you go. Everything comes from what you share.
          </p>
        </Card>
      </div>
      <QuickNav />
    </div>
  );
}

/* ---------- Dashboard with saved data ---------- */

function StartedDashboard({ data }: { data: Started }) {
  const { counts, about, next } = data;
  const firstName = about.name.replace(/\s*\(demo\)\s*/i, "").split(" ")[0];
  const done = data.completion.filter((s) => s.done).length;

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* 1. Welcome */}
      <section aria-labelledby="welcome" className="grid gap-6 lg:grid-cols-[1.35fr_1fr] lg:items-stretch lg:gap-8">
        <div className="flex flex-col justify-center">
          <Eyebrow>Dashboard</Eyebrow>
          <h1 id="welcome" className="mt-4 text-display-lg">
            {greeting()}
            {firstName ? `, ${firstName}` : ""}.
          </h1>
          <p className="mt-4 max-w-xl text-lg leading-relaxed text-espresso-700">{data.encouragement}</p>
          {about.location ? <p className="mt-3 text-sm text-muted">{about.location}</p> : null}
        </div>

        <Card className="flex min-w-0 flex-col p-6 sm:p-7" data-testid="dashboard-next">
          <div className="flex items-center gap-5">
            <CompletionRing done={done} total={data.completion.length} />
            <div className="min-w-0">
              <p className="font-display text-2xl leading-tight">Journey progress</p>
              <p className="mt-1 text-sm text-muted">{completionLabel(done, data.completion.length)}</p>
            </div>
          </div>
          <p className="mt-3 text-xs leading-relaxed text-muted">{COMPLETION_NOTE}</p>
          <ol className="mt-3 flex gap-1" aria-label="SkillBridge journey steps">
            {data.completion.map((s) => (
              <li key={s.id} className={cn("h-1 flex-1 rounded-full", s.done ? "bg-sage" : "bg-beige")} title={s.label}>
                <span className="sr-only">
                  {s.label}: {s.done ? "done" : "not done yet"}
                </span>
              </li>
            ))}
          </ol>
          <div className="mt-5 flex-1 border-t border-line pt-5">
            <p className="label-caps text-terracotta-700">Next recommended action</p>
            <p className="mt-2 font-display text-2xl leading-tight">{next.title}</p>
            <p className="mt-1.5 text-sm leading-relaxed text-espresso-700">{next.detail}</p>
          </div>
          <ButtonLink href={next.href} className="mt-5 w-full sm:w-auto sm:self-start">
            {next.cta} <ArrowRight aria-hidden />
          </ButtonLink>
        </Card>
      </section>

      {about.demo ? (
        <Notice tone="gold">
          <strong className="font-semibold">Demonstration data.</strong> Tunde is fictional. His answers were prepared for the demo;
          every result below is produced by the app {data.mode === "live" ? "using the live AI model" : "using the prepared rule-based sample engine, because live AI isn't switched on here"}.
        </Notice>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* 2. Skills overview */}
        <Panel className="lg:col-span-5" icon={Sparkles} eyebrow="Skills overview" title="Your skills" href="/skills" cta="View all skills" testId="dashboard-stats">
          <dl className="grid grid-cols-3 divide-x divide-line rounded-[var(--radius-control)] border border-line bg-ivory/60">
            <Stat label="Discovered" value={counts.skillsDiscovered} />
            <Stat label="Confirmed" value={counts.skillsConfirmed} />
            <Stat label="To confirm" value={counts.skillsAwaiting} />
          </dl>
          {data.skills.length ? (
            <>
              <ul className="mt-5 flex flex-wrap gap-2">
                {data.skills.slice(0, 6).map((s) => (
                  <li key={s.id}>
                    <Badge tone={s.confirmed ? "sage" : "neutral"}>
                      {s.confirmed ? <Check className="size-3" aria-label="confirmed" /> : null}
                      {s.name}
                    </Badge>
                  </li>
                ))}
                {counts.skillsDiscovered > 6 ? (
                  <li className="self-center text-xs text-muted">+{counts.skillsDiscovered - 6} more</li>
                ) : null}
              </ul>
              {counts.skillsNeedingEvidence ? (
                <p className="mt-4 text-xs text-muted">
                  {counts.skillsNeedingEvidence} {counts.skillsNeedingEvidence === 1 ? "skill needs" : "skills need"} more evidence (low confidence, under 40).
                </p>
              ) : null}
            </>
          ) : (
            <div className="mt-4">
              <Empty>No skills yet. {counts.activities ? "You're ready to discover them." : "Add a few activities first."}</Empty>
            </div>
          )}
        </Panel>

        {/* 3. Career direction */}
        <Panel
          className="lg:col-span-7"
          icon={Compass}
          eyebrow="Career direction"
          title="Paths that suit you"
          href="/careers"
          cta={data.careers ? "Explore career paths" : "See career paths"}
        >
          {data.careers?.length ? (
            <ol className="divide-y divide-line">
              {data.careers.slice(0, 3).map((c, i) => (
                <li key={c.id} className="flex gap-4 py-4 first:pt-0 last:pb-0">
                  <span className="font-display text-2xl leading-none text-terracotta-700" aria-hidden>
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                      <h3 className="font-medium text-espresso">{c.title}</h3>
                      {c.suitability !== null ? <span className="text-xs text-muted">Indicative fit estimate {c.suitability}/100</span> : null}
                    </div>
                    <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-espresso-700">{c.why}</p>
                  </div>
                </li>
              ))}
            </ol>
          ) : (
            <Empty>{counts.skillsDiscovered ? "Not generated yet. Your career paths will be built on the skills you've confirmed." : "Discover your skills first, then see the paths they lead to."}</Empty>
          )}
        </Panel>

        {/* 4. 90-day roadmap */}
        <RoadmapPanel data={data} />

        {/* 5. Proof of Work */}
        <Panel className="lg:col-span-5" icon={Hammer} eyebrow="Proof of work" title="Your projects" href="/proof-of-work" cta="View projects">
          {data.projects.length ? (
            <>
              <p className="text-sm text-espresso-700">
                {counts.projectsActive} in progress · {counts.projectsDone} completed · {counts.projectsTotal} suggested
              </p>
              <ul className="mt-4 space-y-2.5">
                {data.projects.map((p) => (
                  <li key={p.id} className="flex items-center justify-between gap-3 rounded-[var(--radius-control)] border border-line bg-ivory/60 px-4 py-3">
                    <span className="min-w-0 text-sm font-medium leading-snug text-espresso">{p.title}</span>
                    <StatusBadge status={p.status} />
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <Empty>No projects suggested yet. Once you have career paths, you&rsquo;ll get small, practical projects to show what you can do.</Empty>
          )}
        </Panel>

        {/* 6. Opportunities */}
        <Panel className="lg:col-span-8" icon={Briefcase} eyebrow="Opportunities" title="Matched for you" href="/opportunities" cta="See all opportunities">
          {data.opportunities.length ? (
            <>
              <ul className="grid gap-3 sm:grid-cols-3">
                {data.opportunities.map((o, i) => (
                  // Two on phones keeps the page short; all three from tablet up.
                  <li key={o.id} className={cn("flex flex-col rounded-[var(--radius-control)] border border-line bg-ivory/60 p-4", i > 1 && "max-sm:hidden")}>
                    <div className="flex flex-wrap gap-1.5">
                      <Badge tone="neutral">{o.typeLabel}</Badge>
                      <Badge tone="gold" title={SAMPLE_NOTICE}>
                        Sample
                      </Badge>
                    </div>
                    <h3 className="mt-3 text-sm font-medium leading-snug text-espresso">{o.title}</h3>
                    <p className="mt-1 text-xs text-muted">
                      {o.org} · {o.location}
                    </p>
                  </li>
                ))}
              </ul>
              <p className="mt-4 text-xs text-muted">
                {counts.opportunitiesMatched} matched · {counts.opportunitiesSaved} saved. All listings are fictional samples until real listings are connected.
              </p>
            </>
          ) : (
            <Empty>No matches yet. Opportunities are matched to your skills, career paths and interests as you add them.</Empty>
          )}
        </Panel>

        <Panel className="lg:col-span-4" icon={UserRound} eyebrow="Preferences" title="How you like to work" href="/preferences" cta={data.preferences ? "See details" : "Answer 8 questions"}>
          {data.preferences ? (
            data.preferences.length ? (
              <ul className="space-y-1.5 text-sm text-espresso-700">
                {data.preferences.map((p) => (
                  <li key={p}>{p}</li>
                ))}
              </ul>
            ) : (
              <Empty>No strong leanings: you&rsquo;re comfortable with many ways of working.</Empty>
            )
          ) : (
            <Empty>Not answered yet.</Empty>
          )}
          <p className="mt-3 text-xs text-muted">Preferences, not a personality type. They never count as a skill.</p>
        </Panel>
      </div>

      {/* 7. Quick navigation */}
      <QuickNav />
    </div>
  );
}

function RoadmapPanel({ data }: { data: Started }) {
  const roadmap = data.roadmap[0] ?? null;
  const pct = roadmap && roadmap.total ? Math.round((roadmap.done / roadmap.total) * 100) : 0;
  const focus = data.roadmapFocus;
  return (
    <Panel className="lg:col-span-7" icon={Map} eyebrow="90-day roadmap" title={roadmap ? roadmap.pathTitle : "Your roadmap"} href="/roadmap" cta={roadmap ? "View full roadmap" : "Make a roadmap"}>
      {roadmap ? (
        <>
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="text-espresso-700">
              {roadmap.done} of {roadmap.total} tasks done
            </span>
            <span className="font-medium text-sage-700">{pct}%</span>
          </div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-beige" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Roadmap progress">
            <div className="h-full rounded-full bg-sage transition-[width] duration-500" style={{ width: `${pct}%` }} />
          </div>
          {focus?.phase && focus.nextTask ? (
            <div className="mt-5 grid gap-3 sm:grid-cols-[auto_1fr]">
              <div className="rounded-[var(--radius-control)] bg-sand/80 px-4 py-3">
                <p className="label-caps text-taupe-700">Current phase</p>
                <p className="mt-1 font-display text-xl leading-tight">{focus.phase.label}</p>
                <p className="text-xs text-muted">{focus.phase.days}</p>
              </div>
              <div className="rounded-[var(--radius-control)] border border-terracotta-100 bg-terracotta-50 px-4 py-3">
                <p className="label-caps text-terracotta-700">Next task · Week {focus.nextTask.week}</p>
                <p className="mt-1 font-medium leading-snug text-espresso">{focus.nextTask.title}</p>
                <p className="text-xs text-muted">About {focus.nextTask.hours} {focus.nextTask.hours === 1 ? "hour" : "hours"}</p>
              </div>
            </div>
          ) : (
            <Notice tone="sage" className="mt-5">
              Every task on this roadmap is ticked. Well done.
            </Notice>
          )}
        </>
      ) : (
        <Empty>No roadmap yet. Choose a career path and we&rsquo;ll build a 90-day plan: learn, build, then get opportunity-ready.</Empty>
      )}
    </Panel>
  );
}

/* ---------- Building blocks ---------- */

function Panel({
  title,
  eyebrow,
  href,
  cta,
  icon: Icon,
  className,
  testId,
  children,
}: {
  title: string;
  eyebrow: string;
  href: string;
  cta: string;
  icon: LucideIcon;
  className?: string;
  testId?: string;
  children: ReactNode;
}) {
  return (
    <Card className={cn("flex min-w-0 flex-col p-6 sm:p-7", className)} data-testid={testId}>
      <div className="flex items-start gap-3">
        <span className="arch flex h-10 w-9 shrink-0 items-end justify-center bg-terracotta-50 pb-2 text-terracotta-700" aria-hidden>
          <Icon className="size-4" />
        </span>
        <div className="min-w-0">
          <p className="label-caps text-taupe-700">{eyebrow}</p>
          <h2 className="mt-1 text-display-sm">{title}</h2>
        </div>
      </div>
      <div className="mt-5 flex-1">{children}</div>
      <Link href={href} className="mt-6 inline-flex items-center gap-1.5 self-start text-sm font-medium text-terracotta-700 underline-offset-4 hover:underline">
        {cta} <ArrowRight className="size-4" aria-hidden />
      </Link>
    </Card>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="px-3 py-4 text-center">
      <dd className="font-display text-4xl leading-none text-espresso">{value}</dd>
      <dt className="mt-2 text-xs text-muted">{label}</dt>
    </div>
  );
}

function StatusBadge({ status }: { status: ProofStatus }) {
  const cls = "shrink-0 whitespace-nowrap";
  if (status === "done") return <Badge tone="sage" className={cls}>Completed</Badge>;
  if (status === "in-progress") return <Badge tone="terracotta" className={cls}>In progress</Badge>;
  return <Badge tone="neutral" className={cls}>Not started</Badge>;
}

function CompletionRing({ done, total }: { done: number; total: number }) {
  const pct = total ? Math.round((done / total) * 100) : 0;
  const r = 30;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative size-20 shrink-0" role="img" aria-label={`${completionLabel(done, total)} (${pct}%)`}>
      <svg viewBox="0 0 72 72" className="size-full -rotate-90" aria-hidden>
        <circle cx="36" cy="36" r={r} fill="none" strokeWidth="5" className="stroke-beige" />
        <circle cx="36" cy="36" r={r} fill="none" strokeWidth="5" strokeLinecap="round" className="stroke-sage transition-[stroke-dashoffset] duration-700" strokeDasharray={c} strokeDashoffset={c * (1 - pct / 100)} />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center font-display text-2xl text-espresso" aria-hidden>
        {pct}%
      </span>
    </div>
  );
}

function QuickNav() {
  const items = appNav.filter((i) => i.href !== "/dashboard");
  return (
    <nav aria-labelledby="quick-nav">
      <h2 id="quick-nav" className="label-caps font-sans text-taupe-700">
        Quick navigation
      </h2>
      <ul className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-6">
        {items.map((item) => (
          <li key={item.href}>
            <QuickLink href={item.href} icon={item.icon}>
              {item.label}
            </QuickLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}

function QuickLink({ href, icon: Icon, children }: { href: string; icon: LucideIcon; children: ReactNode }) {
  return (
    <Link
      href={href}
      className="flex h-full flex-col items-center gap-2 rounded-[var(--radius-card)] border border-line bg-paper px-2 py-4 text-center text-xs text-espresso-700 transition-[border-color,box-shadow,color] hover:border-line-strong hover:text-espresso hover:shadow-[var(--shadow-soft)] sm:text-sm"
    >
      <Icon className="size-5 text-terracotta-700" strokeWidth={1.6} aria-hidden />
      {children}
    </Link>
  );
}

function Empty({ children }: { children: ReactNode }) {
  return <p className="text-sm leading-relaxed text-muted">{children}</p>;
}
