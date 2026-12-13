"use client";

import { useCallback, useEffect, useState } from "react";
import { ArrowRight, CircleCheck, Columns3, Sprout } from "lucide-react";
import { api, ApiError } from "@/lib/api-client";
import { gapTypeLabels, readinessInfo, type CareerPath, type StoredCareers } from "@/lib/careers/schema";
import { buildSkills, compareRows, firstSentence, FIT_NOTE, fitExplanation, fitLabel, haveSkills, topPaths } from "@/lib/careers/present";
import { applicationInfo, applicationOf, type ApplicationLevel } from "@/lib/skills/schema";
import { CareerDetails, DifficultyBadge, SuitabilityScore } from "./career-details";
import { Badge } from "@/components/ui/badge";
import { Button, ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ErrorState, LoadingState, Notice } from "@/components/ui/status";
import { WithdrawnNotice, type Withdrawal } from "@/components/ui/withdrawn-notice";

type CareersResponse = {
  result: StoredCareers | null;
  evidence?: Record<string, { label: string; quote: string; kind: string }>;
  stale: boolean;
  /** Set when the last result was removed because an account it used was disconnected. */
  withdrawn?: Withdrawal;
  readiness: { ready: boolean; missing: Array<"skills" | "preferences"> };
  mode: "live" | "demo";
};

const progressMessages = [
  "Looking at your reviewed skills…",
  "Matching them to real roles…",
  "Working out the skills to build next…",
  "Finding ways in that suit your age…",
];

const typeLabel = { demonstrated: "Demonstrated", "self-reported": "Self-reported", inferred: "Potential" } as const;
const readinessTone = { "strong-start": "sage", "some-groundwork": "gold", "bigger-step": "neutral" } as const;

/** Understood, practised, done on your own, and still to build: kept apart so theory is never shown as proven ability. */
function SkillBreakdown({ applications, toBuild }: { applications: ApplicationLevel[]; toBuild: number }) {
  const count = (...levels: ApplicationLevel[]) => applications.filter((a) => levels.includes(a)).length;
  const rows = [
    { label: "Done on your own", n: count("independent", "repeated") },
    { label: "Practised with help", n: count("assisted") },
    { label: "Understood, not yet practised", n: count("theoretical") },
    { label: "Still to build", n: toBuild },
  ];
  return (
    <dl data-testid="skill-breakdown" className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
      {rows.map((r) => (
        <div key={r.label} className="rounded-[var(--radius-control)] bg-ivory px-3 py-2">
          <dt className="text-xs text-muted">{r.label}</dt>
          <dd className="font-display text-2xl text-espresso">{r.n}</dd>
        </div>
      ))}
    </dl>
  );
}

export function CareersView() {
  const [data, setData] = useState<CareersResponse | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [running, setRunning] = useState(false);
  const [runError, setRunError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);
  const [comparing, setComparing] = useState(false);

  const load = useCallback(async () => {
    setLoadError(null);
    try {
      setData(await api<CareersResponse>("/api/analysis/careers"));
    } catch (e) {
      setLoadError(e instanceof ApiError ? e.message : "We couldn't load your career paths.");
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial data load
    void load();
  }, [load]);

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setTick((t) => t + 1), 4000);
    return () => clearInterval(id);
  }, [running]);

  async function run(force: boolean) {
    setRunning(true);
    setRunError(null);
    setTick(0);
    try {
      setData(await api<CareersResponse>("/api/analysis/careers", { method: "POST", body: { force } }));
    } catch (e) {
      setRunError(e instanceof ApiError ? e.message : "Something went wrong. Please try again.");
    } finally {
      setRunning(false);
    }
  }

  if (loadError) return <ErrorState message={loadError} action={<Button onClick={load}>Try again</Button>} />;
  if (!data) return <LoadingState message="Loading…" />;

  if (!data.readiness.ready && !data.result) {
    const needsSkills = data.readiness.missing.includes("skills");
    return (
      <Notice className="max-w-xl">
        <p>
          {needsSkills
            ? "First find and review your skills. We need at least one skill you've shown or told us about."
            : "First take the short work-preference check, so we know how you like to work."}
        </p>
        <ButtonLink href={needsSkills ? "/skills" : "/preferences"} className="mt-4">
          {needsSkills ? "Go to my skills" : "Take the check"}
        </ButtonLink>
      </Notice>
    );
  }

  const demoBanner =
    data.mode === "demo" ? (
      <Notice tone="gold" className="mb-8">
        <strong className="font-semibold">Demo mode.</strong> Live AI isn&rsquo;t switched on, so these come from simple rules.
      </Notice>
    ) : null;

  if (running) {
    return (
      <div className="max-w-xl">
        {demoBanner}
        <Card className="p-8 text-center">
          <div className="mx-auto size-10 animate-spin rounded-full border-2 border-beige border-t-terracotta" aria-hidden />
          <p role="status" aria-live="polite" className="mt-6 font-display text-3xl">
            {progressMessages[tick % progressMessages.length]}
          </p>
          <p className="mt-3 text-sm text-muted">This can take up to a minute.</p>
        </Card>
      </div>
    );
  }

  const errorPanel = runError ? (
    <div className="mb-8">
      <ErrorState title="That didn't finish" message={runError} action={<Button onClick={() => run(true)}>Try again</Button>} />
    </div>
  ) : null;

  if (!data.result) {
    return (
      <div className="max-w-xl">
        {demoBanner}
        {errorPanel}
        <WithdrawnNotice withdrawn={data.withdrawn} what="career paths" kind="removed" className="mb-8" />
        <div className="arch flex flex-col items-center bg-beige px-8 pb-10 pt-24 text-center">
          <p className="label-caps text-muted">Ready when you are</p>
          <p className="mt-4 font-display text-4xl leading-tight">Let&rsquo;s find your career paths.</p>
          <p className="mt-4 text-sm leading-relaxed text-espresso-700">
            Up to three realistic careers built on the skills you already have, with what to learn next.
          </p>
          <Button size="lg" className="mt-8" onClick={() => run(false)}>
            Show my career paths
          </Button>
        </div>
      </div>
    );
  }

  const { careers, skills, removedClaims, createdAt } = data.result;
  const skillById = new Map(skills.map((s) => [s.id, s]));
  const lookup = (id: string) => skillById.get(id);
  const top = topPaths(careers.paths);

  return (
    <div>
      {demoBanner}
      {errorPanel}
      {data.stale ? (
        <Notice className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <span>Your skills or answers have changed since these were made.</span>
          {data.readiness.ready ? (
            <Button variant="secondary" onClick={() => run(false)}>
              Update
            </Button>
          ) : (
            <ButtonLink href="/skills" variant="secondary">
              Review my skills
            </ButtonLink>
          )}
        </Notice>
      ) : null}

      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="font-display text-4xl">
            Your top {top.length === 1 ? "career" : `${top.length} careers`}
          </h2>
          <p className="mt-2 max-w-2xl text-muted">{firstSentence(careers.intro)}</p>
        </div>
        {top.length > 1 ? (
          <Button variant="secondary" onClick={() => setComparing((v) => !v)} aria-expanded={comparing} aria-controls="compare-careers">
            <Columns3 className="size-4" aria-hidden /> {comparing ? "Hide comparison" : "Compare careers"}
          </Button>
        ) : null}
      </div>

      {comparing ? <CompareTable paths={top} lookup={lookup} /> : null}

      <ol className="mt-8 space-y-6">
        {top.map((p, i) => (
          <li key={p.id} data-career={p.id}>
            <PathCard path={p} rank={i + 1} lookup={lookup} evidence={data.evidence ?? {}} skillById={skillById} />
          </li>
        ))}
      </ol>

      <div className="mt-10 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
        <button type="button" className="font-semibold text-terracotta-700 underline-offset-4 hover:underline" onClick={() => run(true)}>
          Suggest again
        </button>
        <a href="/report" className="font-semibold text-terracotta-700 underline-offset-4 hover:underline">
          Full career report
        </a>
        <span className="text-xs text-muted">
          Made {new Date(createdAt).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}.
          {removedClaims > 0 ? ` We left out ${removedClaims} suggestion${removedClaims === 1 ? "" : "s"} that weren't backed by your skills.` : ""}
        </span>
      </div>
    </div>
  );
}

type SkillRow = StoredCareers["skills"][number];
type Evidence = NonNullable<CareersResponse["evidence"]>;

function PathCard({ path: p, rank, lookup, evidence, skillById }: { path: CareerPath; rank: number; lookup: (id: string) => SkillRow | undefined; evidence: Evidence; skillById: Map<string, SkillRow> }) {
  const [open, setOpen] = useState(false);
  const fit = fitLabel(p.suitability?.total);
  const have = haveSkills(p, lookup);
  const build = buildSkills(p);
  // The strongest piece of evidence among the skills this path uses.
  const support = p.matchedSkills.map((m) => ({ skill: lookup(m.skillId), ev: evidence[m.skillId] })).find((x) => x.skill && x.ev);

  return (
    <Card className="p-6 sm:p-8">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <p className="label-caps text-terracotta-700">{rank === 1 ? "Best match" : `Option ${rank}`}</p>
          <h3 className="mt-1 font-display text-3xl leading-tight sm:text-4xl">{p.title}</h3>
          <p className="mt-2 max-w-2xl leading-relaxed text-espresso-700">{firstSentence(p.whyFit)}</p>
        </div>
        {p.suitability && fit ? (
          <div className="shrink-0 rounded-[var(--radius-control)] bg-ivory px-5 py-4 sm:w-52 sm:text-right">
            <p className="font-display text-4xl leading-none text-espresso" data-testid="suitability">
              {p.suitability.total}
              <span className="text-lg text-muted">/100</span>
            </p>
            <Badge tone={fit.tone} className="mt-2">{fit.label}</Badge>
            <p className="mt-2 text-xs leading-relaxed text-muted">{fitExplanation(p) ?? FIT_NOTE}</p>
          </div>
        ) : null}
      </div>

      <div className="mt-6 grid gap-5 md:grid-cols-2">
        <div>
          <p className="flex items-center gap-2 text-sm font-semibold text-sage-700">
            <CircleCheck className="size-4" aria-hidden /> Skills you have
          </p>
          <ul className="mt-2 flex flex-wrap gap-2" aria-label="Skills you have">
            {have.map((n) => (
              <li key={n}><Badge tone="sage">{n}</Badge></li>
            ))}
          </ul>
        </div>
        <div>
          <p className="flex items-center gap-2 text-sm font-semibold text-terracotta-700">
            <Sprout className="size-4" aria-hidden /> Skills to build
          </p>
          {build.length ? (
            <ul className="mt-2 flex flex-wrap gap-2" aria-label="Skills to build">
              {build.map((g) => (
                <li key={g.name}>
                  <Badge tone={g.essential ? "terracotta" : "neutral"} title={g.essential ? "Needed to start" : "Helpful later"}>
                    {g.name}
                    <span className="sr-only">{g.essential ? " (needed to start)" : " (helpful later)"}</span>
                  </Badge>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-sm text-muted">No big gaps. Focus on showing your skills.</p>
          )}
        </div>
      </div>

      {support ? (
        <p className="mt-5 border-l-2 border-sage/60 pl-4 text-sm text-espresso-700" data-evidence>
          <span className="font-semibold text-espresso">Why we think this: </span>
          your {support.skill!.name.toLowerCase()} shows in{" "}
          {support.ev!.kind === "image" ? "your portfolio" : <>&ldquo;{support.ev!.quote}&rdquo;</>}
        </p>
      ) : null}

      <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
        <button type="button" className="self-start text-sm font-semibold text-terracotta-700 underline-offset-4 hover:underline" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
          {open ? "Hide details" : "Show details"}
        </button>
        <ButtonLink href={`/roadmap?path=${encodeURIComponent(p.id)}`} className="w-full sm:w-auto">
          Choose this career <ArrowRight className="size-4" aria-hidden />
        </ButtonLink>
      </div>

      {open ? <PathDetails path={p} evidence={evidence} skillById={skillById} /> : null}
    </Card>
  );
}

/** Everything else about a path: score breakdown, evidence for each skill, gaps, fit and the career detail. */
function PathDetails({ path: p, evidence, skillById }: { path: CareerPath; evidence: Evidence; skillById: Map<string, SkillRow> }) {
  const gaps = [...p.gaps].sort((a, b) => Number(b.importance === "essential") - Number(a.importance === "essential"));
  return (
    <div className="mt-6 space-y-6 border-t border-line pt-6">
      <div className="flex flex-wrap gap-2">
        {p.matchesInterest ? <Badge tone="gold">You&rsquo;re interested in this</Badge> : null}
        <Badge tone={readinessTone[p.readiness]} title={readinessInfo[p.readiness].detail}>{readinessInfo[p.readiness].label}</Badge>
        <DifficultyBadge path={p} />
      </div>
      <p className="text-sm leading-relaxed text-espresso-700">{p.summary}</p>
      <SuitabilityScore path={p} />

      <section aria-label="Evidence for each skill">
        <h4 className="text-sm font-semibold text-espresso">How your evidence supports it</h4>
        <SkillBreakdown applications={p.matchedSkills.map((m) => skillById.get(m.skillId)).filter((s) => !!s).map((s) => applicationOf(s!))} toBuild={p.gaps.length} />
        <ul className="mt-4 space-y-3">
          {p.matchedSkills.map((m) => {
            const s = skillById.get(m.skillId);
            if (!s) return null;
            const ev = evidence[m.skillId];
            return (
              <li key={m.skillId} className="rounded-[var(--radius-control)] border border-line bg-paper p-3">
                <p className="flex flex-wrap items-center gap-2 text-sm font-semibold text-espresso">
                  {s.name}
                  <Badge tone={s.confirmed ? "sage" : "neutral"}>
                    {typeLabel[s.type]}
                    {s.confirmed ? ", confirmed" : ""}
                  </Badge>
                  <span className="text-xs font-normal text-muted">{applicationInfo[applicationOf(s)].short}</span>
                </p>
                <p className="mt-1 text-sm text-muted">{m.how}</p>
                {ev ? (
                  <p className="mt-2 border-l-2 border-sage/60 pl-3 text-xs text-espresso-700">
                    {ev.kind === "image" ? ev.quote : <>&ldquo;{ev.quote}&rdquo;</>}
                    <span className="text-muted"> · {ev.label}</span>
                  </p>
                ) : null}
              </li>
            );
          })}
        </ul>
      </section>

      {gaps.length ? (
        <section aria-label="Skills to build in detail">
          <h4 className="text-sm font-semibold text-espresso">Skills to build</h4>
          <ul className="mt-3 space-y-3">
            {gaps.map((g) => (
              <li key={g.name} className="rounded-[var(--radius-control)] border border-line bg-paper p-3 text-sm">
                <p className="flex flex-wrap items-center gap-2 font-semibold text-espresso">
                  {g.name}
                  <Badge tone={g.importance === "essential" ? "terracotta" : "neutral"}>{g.importance === "essential" ? "Needed to start" : "Helpful later"}</Badge>
                  <span className="text-xs font-normal text-muted">{gapTypeLabels[g.type]}</span>
                </p>
                <p className="mt-1 text-muted">{g.why}</p>
                <p className="mt-1 text-espresso-700"><span className="font-semibold">How to build it: </span>{g.howToBuild}</p>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <div className="grid gap-6 md:grid-cols-2">
        <div>
          <h4 className="text-sm font-semibold text-espresso">How it fits the way you like to work</h4>
          <p className="mt-1 text-sm leading-relaxed text-espresso-700">{p.styleFit}</p>
        </div>
        <div>
          <h4 className="text-sm font-semibold text-espresso">Ways in</h4>
          <ul className="mt-1 list-disc space-y-1 pl-5 text-sm leading-relaxed text-espresso-700">
            {p.entryRoutes.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
        </div>
      </div>
      <CareerDetails path={p} />
    </div>
  );
}

function CompareTable({ paths, lookup }: { paths: CareerPath[]; lookup: (id: string) => SkillRow | undefined }) {
  const rows = compareRows(paths, lookup);
  return (
    <div id="compare-careers" className="mt-6">
      {/* Phones: one block per career, the same facts in the same order. */}
      <ul className="grid gap-4 md:hidden">
        {paths.map((p, i) => (
          <li key={p.id} className="rounded-[var(--radius-card)] border border-line bg-paper p-5">
            <p className="font-display text-2xl leading-tight">{p.title}</p>
            <dl className="mt-3 space-y-2 text-sm">
              {rows.map((r) => (
                <div key={r.label}>
                  <dt className="text-xs font-semibold uppercase tracking-wide text-muted">{r.label}</dt>
                  <dd className="text-espresso-700">{r.values[i]}</dd>
                </div>
              ))}
            </dl>
            <a href={`/roadmap?path=${encodeURIComponent(p.id)}`} className="mt-3 inline-block text-sm font-semibold text-terracotta-700 underline-offset-4 hover:underline">
              Choose this one
            </a>
          </li>
        ))}
      </ul>
      <div className="hidden overflow-x-auto rounded-[var(--radius-card)] border border-line bg-paper md:block">
      <table className="w-full text-left text-sm">
        <caption className="sr-only">Your careers side by side</caption>
        <thead className="bg-sand/70">
          <tr>
            <th scope="col" className="w-40 px-4 py-3"><span className="sr-only">Compare</span></th>
            {paths.map((p) => (
              <th key={p.id} scope="col" className="px-4 py-3 font-display text-lg font-medium text-espresso">{p.title}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.label} className="border-t border-line align-top">
              <th scope="row" className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-muted">{r.label}</th>
              {r.values.map((v, i) => (
                <td key={i} className="px-4 py-3 text-espresso-700">{v}</td>
              ))}
            </tr>
          ))}
          <tr className="border-t border-line">
            <th scope="row" className="px-4 py-3"><span className="sr-only">Choose</span></th>
            {paths.map((p) => (
              <td key={p.id} className="px-4 py-3">
                <a href={`/roadmap?path=${encodeURIComponent(p.id)}`} className="text-sm font-semibold text-terracotta-700 underline-offset-4 hover:underline">
                  Choose this one
                </a>
              </td>
            ))}
          </tr>
        </tbody>
      </table>
      </div>
      <p className="mt-3 text-xs text-muted">{FIT_NOTE}</p>
    </div>
  );
}
