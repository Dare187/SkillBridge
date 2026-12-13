"use client";

import { useCallback, useEffect, useState } from "react";
import { api, ApiError } from "@/lib/api-client";
import { dimensions } from "@/lib/preferences/questions";
import type { StoredInsights, StyleKey } from "@/lib/insights/schema";
import { TraitProfileSection } from "./trait-profile";
import { Badge } from "@/components/ui/badge";
import { Button, ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ErrorState, LoadingState, Notice } from "@/components/ui/status";
import { WithdrawnNotice, type Withdrawal } from "@/components/ui/withdrawn-notice";

type InsightsResponse = {
  result: StoredInsights | null;
  stale: boolean;
  /** Set when the last result was removed because an account it used was disconnected. */
  withdrawn?: Withdrawal;
  readiness: { ready: boolean; missing: Array<"skills" | "preferences"> };
  mode: "live" | "demo";
};

const progressMessages = [
  "Looking at your reviewed skills…",
  "Reading how you like to work…",
  "Grouping your strengths…",
  "Finding directions your skills support…",
];

const styleLabel = (key: StyleKey) => (key === "setting" ? "Where you like to work" : dimensions[key].label);
const typeLabel = { demonstrated: "Demonstrated", "self-reported": "Self-reported", inferred: "Potential" } as const;

export function InsightsView() {
  const [data, setData] = useState<InsightsResponse | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [running, setRunning] = useState(false);
  const [runError, setRunError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);

  const load = useCallback(async () => {
    setLoadError(null);
    try {
      setData(await api<InsightsResponse>("/api/analysis/insights"));
    } catch (e) {
      setLoadError(e instanceof ApiError ? e.message : "We couldn't load your combined profile.");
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
      setData(await api<InsightsResponse>("/api/analysis/insights", { method: "POST", body: { force } }));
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
        <strong className="font-semibold">Demo profile.</strong> The AI isn&rsquo;t connected yet, so this comes from
        simple rules. Once the AI key is added, you&rsquo;ll get a more personal result.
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
        <WithdrawnNotice withdrawn={data.withdrawn} what="combined profile" kind="removed" className="mb-8" />
        <div className="arch flex flex-col items-center bg-beige px-8 pb-10 pt-24 text-center">
          <p className="label-caps text-muted">Ready when you are</p>
          <p className="mt-4 font-display text-4xl leading-tight">Let&rsquo;s bring it all together.</p>
          <p className="mt-4 text-sm leading-relaxed text-espresso-700">
            We&rsquo;ll group your reviewed skills into strengths and suggest directions they support. How you like to
            work only adds notes on the kind of role you may enjoy.
          </p>
          <Button size="lg" className="mt-8" onClick={() => run(false)}>
            Build my combined profile
          </Button>
        </div>
      </div>
    );
  }

  const { insights, skills, removedClaims, createdAt } = data.result;
  const skillById = new Map(skills.map((s) => [s.id, s]));
  const chips = (ids: string[]) => (
    <ul className="mt-4 flex flex-wrap gap-2">
      {ids.map((id) => {
        const s = skillById.get(id);
        if (!s) return null;
        return (
          <li key={id}>
            <Badge tone={s.confirmed ? "sage" : "neutral"} title={`${typeLabel[s.type]}${s.confirmed ? ", confirmed by you" : ", not yet confirmed"}`}>
              {s.name}
              <span className="font-normal opacity-80">· {typeLabel[s.type]}</span>
            </Badge>
          </li>
        );
      })}
    </ul>
  );

  return (
    <div>
      {demoBanner}
      {errorPanel}
      {data.stale ? (
        <Notice className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <span>Your skills or answers have changed since this was made.</span>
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
        <p className="label-caps text-terracotta">In short</p>
        <p className="mt-4 max-w-3xl text-lg leading-relaxed text-beige">{insights.summary}</p>
      </div>

      <section className="mt-14" aria-labelledby="strengths-heading">
        <h2 id="strengths-heading" className="font-display text-4xl">
          Your strengths
        </h2>
        <p className="mt-2 text-sm text-muted">Built only from your skills. Green skills are ones you confirmed.</p>
        <ul className="mt-6 grid gap-6 md:grid-cols-2">
          {insights.strengths.map((s) => (
            <li key={s.title}>
              <Card className="h-full">
                <h3 className="text-lg font-semibold">{s.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-espresso-700">{s.explanation}</p>
                {chips(s.skillIds)}
              </Card>
            </li>
          ))}
        </ul>
      </section>

      {insights.traitProfile ? (
        <section className="mt-14" aria-labelledby="traits-heading">
          <h2 id="traits-heading" className="font-display text-4xl">
            Your trait profile
          </h2>
          <p className="mt-2 text-sm text-muted">Ten traits, each scored 1 to 5 from what you&rsquo;ve shown.</p>
          <div className="mt-6">
            <TraitProfileSection profile={insights.traitProfile} skillName={(id) => skillById.get(id)?.name ?? null} />
          </div>
        </section>
      ) : null}

      {insights.workStyle.length ? (
        <section className="mt-14" aria-labelledby="style-heading">
          <h2 id="style-heading" className="font-display text-4xl">
            How you like to work
          </h2>
          <Notice className="mt-4 max-w-3xl">
            These come from your answers to a short reflection, not a test. They describe what you may enjoy, never
            what you can do, and you can change your answers any time.
          </Notice>
          <dl className="mt-6 grid gap-4 md:grid-cols-2">
            {insights.workStyle.map((w) => (
              <div key={w.key} className="rounded-[var(--radius-control)] border border-line bg-paper p-5">
                <dt className="label-caps text-muted">{styleLabel(w.key)}</dt>
                <dd className="mt-2 text-sm leading-relaxed text-espresso">{w.insight}</dd>
              </div>
            ))}
          </dl>
        </section>
      ) : null}

      <section className="mt-14" aria-labelledby="directions-heading">
        <h2 id="directions-heading" className="font-display text-4xl">
          Directions worth exploring
        </h2>
        <p className="mt-2 max-w-3xl text-sm text-muted">
          Each direction rests on skills you&rsquo;ve shown or told us about. These are starting points, not limits.
        </p>
        <ul className="mt-6 grid gap-6 lg:grid-cols-2">
          {insights.directions.map((d) => (
            <li key={d.id} data-direction={d.id}>
              <Card className="h-full">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="label-caps text-terracotta-700">{d.area}</p>
                    <h3 className="mt-1 font-display text-3xl">{d.name}</h3>
                  </div>
                  {d.matchesInterest ? <Badge tone="gold">You&rsquo;re interested in this</Badge> : null}
                </div>
                <p className="mt-4 text-sm font-semibold text-espresso">Why your skills fit</p>
                <p className="mt-1 text-sm leading-relaxed text-espresso-700">{d.why}</p>
                {chips(d.skillIds)}
                <p className="mt-5 text-sm font-semibold text-espresso">How it fits the way you like to work</p>
                <p className="mt-1 text-sm leading-relaxed text-espresso-700">{d.styleFit}</p>
                <p className="mt-5 rounded-[var(--radius-control)] bg-sand/70 p-4 text-sm leading-relaxed text-espresso-700">
                  <span className="font-semibold text-espresso">Where to start: </span>
                  {d.stageNote}
                </p>
              </Card>
            </li>
          ))}
        </ul>
      </section>

      <div className="mt-10 flex flex-col gap-4 border-t border-line pt-8 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-muted">
          Made {new Date(createdAt).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}.
          {removedClaims > 0
            ? ` We left out ${removedClaims} suggestion${removedClaims === 1 ? "" : "s"} that weren't backed by your skills.`
            : ""}
        </p>
        <div className="flex flex-wrap gap-3">
          <ButtonLink href="/skills" variant="secondary">
            Review my skills
          </ButtonLink>
          <ButtonLink href="/preferences" variant="secondary">
            Change my answers
          </ButtonLink>
          <Button variant="secondary" onClick={() => run(true)}>
            Run again
          </Button>
        </div>
      </div>

      <div className="mt-8 flex flex-col gap-4 rounded-[var(--radius-card)] bg-sage-100 p-6 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm leading-relaxed text-sage-700">Next: specific career paths, with the skills to build for each.</p>
        <ButtonLink href="/careers">See my career paths</ButtonLink>
      </div>
    </div>
  );
}
