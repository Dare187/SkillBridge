"use client";

import { useCallback, useEffect, useState } from "react";
import { CircleCheck, Sprout } from "lucide-react";
import { api, ApiError } from "@/lib/api-client";
import { gapTypeLabels, readinessInfo, type StoredCareers } from "@/lib/careers/schema";
import { applicationInfo, applicationOf, type ApplicationLevel } from "@/lib/skills/schema";
import { CareerDetails, DifficultyBadge, SuitabilityScore } from "./career-details";
import { Badge } from "@/components/ui/badge";
import { Button, ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ErrorState, LoadingState, Notice } from "@/components/ui/status";

type CareersResponse = {
  result: StoredCareers | null;
  evidence?: Record<string, { label: string; quote: string; kind: string }>;
  stale: boolean;
  readiness: { ready: boolean; missing: Array<"skills" | "preferences"> };
  mode: "live" | "demo";
};

const progressMessages = [
  "Looking at your reviewed skills…",
  "Matching them to real roles…",
  "Working out the skills to build next…",
  "Finding ways in that suit your age…",
];

const typeLabel = { demonstrated: "Demonstrated", "self-reported": "Self-reported", inferred: "AI-inferred" } as const;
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
        <strong className="font-semibold">Demo career paths.</strong> The AI isn&rsquo;t connected yet, so these come
        from simple rules. Once the AI key is added, you&rsquo;ll get more personal suggestions.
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
        <div className="arch flex flex-col items-center bg-beige px-8 pb-10 pt-24 text-center">
          <p className="label-caps text-muted">Ready when you are</p>
          <p className="mt-4 font-display text-4xl leading-tight">Let&rsquo;s find your career paths.</p>
          <p className="mt-4 text-sm leading-relaxed text-espresso-700">
            We&rsquo;ll suggest two or three realistic roles (fewer if your evidence only supports fewer) that use the skills you already have, with a suitability score, the skills to
            build for each, and ways in that suit your age.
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

      <div className="rounded-[var(--radius-card)] bg-espresso p-8 text-ivory sm:p-10">
        <p className="label-caps text-terracotta">Your paths</p>
        <p className="mt-4 max-w-3xl text-lg leading-relaxed text-beige">{careers.intro}</p>
      </div>

      <ol className="mt-10 space-y-8">
        {careers.paths.map((p, i) => {
          const essential = p.gaps.filter((g) => g.importance === "essential");
          const helpful = p.gaps.filter((g) => g.importance === "helpful");
          return (
            <li key={p.id} data-career={p.id}>
              <Card className="p-6 sm:p-8">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <p className="label-caps text-terracotta-700">
                      Path {i + 1} · {p.area}
                    </p>
                    <h2 className="mt-2 font-display text-4xl">{p.title}</h2>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {p.matchesInterest ? <Badge tone="gold">You&rsquo;re interested in this</Badge> : null}
                    <Badge tone={readinessTone[p.readiness]} title={readinessInfo[p.readiness].detail}>
                      {readinessInfo[p.readiness].label}
                    </Badge>
                    <DifficultyBadge path={p} />
                  </div>
                </div>
                <div className="mt-4 grid gap-6 lg:grid-cols-[1fr_320px]">
                  <p className="max-w-3xl leading-relaxed text-espresso-700">{p.summary}</p>
                  <SuitabilityScore path={p} />
                </div>

                <div className="mt-8 grid gap-8 lg:grid-cols-2">
                  <section aria-label="Skills you already have">
                    <h3 className="flex items-center gap-2 text-sm font-semibold text-sage-700">
                      <CircleCheck className="size-4" aria-hidden /> Skills you already have
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-espresso-700">{p.whyFit}</p>
                    <SkillBreakdown
                      applications={p.matchedSkills.map((m) => skillById.get(m.skillId)).filter((s) => !!s).map((s) => applicationOf(s!))}
                      toBuild={p.gaps.length}
                    />
                    <ul className="mt-4 space-y-3">
                      {[...p.matchedSkills]
                        .sort((a, b) => {
                          const x = skillById.get(a.skillId);
                          const y = skillById.get(b.skillId);
                          return (y ? applicationInfo[applicationOf(y)].n : 0) - (x ? applicationInfo[applicationOf(x)].n : 0);
                        })
                        .map((m) => {
                        const s = skillById.get(m.skillId);
                        if (!s) return null;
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
                            {data.evidence?.[m.skillId] ? (
                              <p className="mt-2 border-l-2 border-sage/60 pl-3 text-xs text-espresso-700" data-evidence>
                                <span className="font-semibold">Evidence: </span>
                                {data.evidence[m.skillId].kind === "image" ? data.evidence[m.skillId].quote : <>&ldquo;{data.evidence[m.skillId].quote}&rdquo;</>}
                                <span className="text-muted"> · {data.evidence[m.skillId].label}</span>
                              </p>
                            ) : null}
                          </li>
                        );
                      })}
                    </ul>
                  </section>

                  <section aria-label="Skills to build">
                    <h3 className="flex items-center gap-2 text-sm font-semibold text-terracotta-700">
                      <Sprout className="size-4" aria-hidden /> Skills to build
                    </h3>
                    {p.gaps.length ? (
                      <ul className="mt-4 space-y-3">
                        {[...essential, ...helpful].map((g) => (
                          <li key={g.name} className="rounded-[var(--radius-control)] border border-line bg-paper p-3">
                            <p className="flex flex-wrap items-center gap-2 text-sm font-semibold text-espresso">
                              {g.name}
                              <Badge tone={g.importance === "essential" ? "terracotta" : "neutral"}>
                                {g.importance === "essential" ? "Needed to start" : "Helpful later"}
                              </Badge>
                              <span className="text-xs font-normal text-muted">{gapTypeLabels[g.type]}</span>
                            </p>
                            <p className="mt-1 text-sm text-muted">{g.why}</p>
                            <p className="mt-2 text-sm text-espresso-700">
                              <span className="font-semibold">How to build it: </span>
                              {g.howToBuild}
                            </p>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="mt-2 text-sm text-muted">No big gaps found. Focus on showing your skills with proof of work.</p>
                    )}
                  </section>
                </div>

                <div className="mt-8 grid gap-6 border-t border-line pt-6 md:grid-cols-2">
                  <div>
                    <p className="text-sm font-semibold text-espresso">How it fits the way you like to work</p>
                    <p className="mt-1 text-sm leading-relaxed text-espresso-700">{p.styleFit}</p>
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-espresso">Ways in</p>
                    <ul className="mt-1 list-disc space-y-1 pl-5 text-sm leading-relaxed text-espresso-700">
                      {p.entryRoutes.map((r) => (
                        <li key={r}>{r}</li>
                      ))}
                    </ul>
                  </div>
                </div>
                <div className="mt-6 rounded-[var(--radius-control)] bg-sage-100/60 p-4 text-sm" data-next-steps>
                  <p className="font-semibold text-espresso">Recommended next steps</p>
                  <ol className="mt-2 list-decimal space-y-1 pl-5 text-espresso-700">
                    {(p.gaps.find((g) => g.importance === "essential") ?? p.gaps[0]) ? (
                      <li>
                        Learn {(p.gaps.find((g) => g.importance === "essential") ?? p.gaps[0])!.name.toLowerCase()}:{" "}
                        {(p.gaps.find((g) => g.importance === "essential") ?? p.gaps[0])!.howToBuild}
                      </li>
                    ) : null}
                    <li>
                      <a href="/roadmap" className="font-semibold text-terracotta-700 underline-offset-4 hover:underline">Make your 90-day roadmap</a> for this path.
                    </li>
                    <li>
                      <a href="/proof-of-work" className="font-semibold text-terracotta-700 underline-offset-4 hover:underline">Start a practical project</a> to show your skills.
                    </li>
                  </ol>
                </div>
                <details className="mt-6 group">
                  <summary className="cursor-pointer text-sm font-semibold text-terracotta-700">Explore this career in detail</summary>
                  <CareerDetails path={p} />
                </details>
              </Card>
            </li>
          );
        })}
      </ol>

      <div className="mt-10 flex flex-col gap-4 border-t border-line pt-8 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-muted">
          Made {new Date(createdAt).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}.
          {removedClaims > 0
            ? ` We left out ${removedClaims} suggestion${removedClaims === 1 ? "" : "s"} that weren't backed by your skills.`
            : ""}
        </p>
        <div className="flex flex-wrap gap-3">
          <ButtonLink href="/insights" variant="secondary">
            My combined profile
          </ButtonLink>
          <ButtonLink href="/report" variant="secondary">
            Full career report
          </ButtonLink>
          <Button variant="secondary" onClick={() => run(true)}>
            Run again
          </Button>
        </div>
      </div>

      <p className="mt-6 text-xs leading-relaxed text-muted">
        &ldquo;Strong start&rdquo;, &ldquo;Some groundwork&rdquo; and &ldquo;Bigger step&rdquo; come from how many of
        your shown or reported skills match and how many essential skills are still to build. They describe where you
        are today, not what you&rsquo;re capable of. Pay isn&rsquo;t shown because it varies too much to estimate fairly.
      </p>
      <div className="mt-8 flex flex-col items-start gap-4 rounded-[var(--radius-card)] bg-terracotta-deep p-8 text-ivory sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="font-display text-3xl">Ready to start on one?</p>
          <p className="mt-1 text-sm text-beige">Turn a path into a 90-day plan that fits your week.</p>
        </div>
        <ButtonLink href="/roadmap" variant="inverse">
          Make my 90-day roadmap
        </ButtonLink>
      </div>
    </div>
  );
}
