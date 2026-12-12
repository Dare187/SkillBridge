"use client";

import { useCallback, useEffect, useState } from "react";
import { api, ApiError } from "@/lib/api-client";
import { manualSkills, type SkillReview, type StoredSkillAnalysis } from "@/lib/skills/schema";
import { AddSkillCard } from "./add-skill-card";
import { Badge } from "@/components/ui/badge";
import { Button, ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ErrorState, LoadingState, Notice } from "@/components/ui/status";

import { SkillReviewCard, type ReviewAction } from "./skill-review-card";
import { SkillsOverview } from "./skills-overview";

type SkillsResponse = { result: StoredSkillAnalysis | null; review: SkillReview; stale: boolean; ready?: boolean; mode: "live" | "demo" };

const progressMessages = [
  "Reading what you've shared…",
  "Looking at your activities and answers…",
  "Reading your CV and portfolio…",
  "Matching each skill to its evidence…",
  "Checking every quote against your own words…",
];

export function SkillsView() {
  const [data, setData] = useState<SkillsResponse | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [running, setRunning] = useState(false);
  const [runError, setRunError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);
  const [reviewError, setReviewError] = useState<string | null>(null);
  const [showRemoved, setShowRemoved] = useState(false);

  const load = useCallback(async () => {
    setLoadError(null);
    try {
      setData(await api<SkillsResponse>("/api/analysis/skills"));
    } catch (e) {
      setLoadError(e instanceof ApiError ? e.message : "We couldn't load your skills.");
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

  async function review(action: ReviewAction) {
    setReviewError(null);
    try {
      const res = await api<{ review: SkillReview }>("/api/analysis/skills/review", { method: "PUT", body: action });
      setData((d) => (d ? { ...d, review: res.review } : d));
      return true;
    } catch (e) {
      setReviewError(e instanceof ApiError ? (e.issues[0]?.message ?? e.message) : "We couldn't save that. Please try again.");
      return false;
    }
  }

  async function run(force: boolean) {
    setRunning(true);
    setRunError(null);
    setTick(0);
    try {
      setData(await api<SkillsResponse>("/api/analysis/skills", { method: "POST", body: { force } }));
    } catch (e) {
      setRunError(e instanceof ApiError ? e.message : "Something went wrong during the analysis. Please try again.");
    } finally {
      setRunning(false);
    }
  }

  if (loadError) return <ErrorState message={loadError} action={<Button onClick={load}>Try again</Button>} />;
  if (!data) return <LoadingState message="Loading…" />;

  if (data.ready === false) {
    return (
      <Notice className="max-w-xl">
        <p>Tell us a little about what you&rsquo;ve done first, then we can look for your skills.</p>
        <ButtonLink href="/experience" className="mt-4">
          Choose your activities
        </ButtonLink>
      </Notice>
    );
  }

  const demoBanner =
    data.mode === "demo" ? (
      <Notice tone="gold" className="mb-8">
        <strong className="font-semibold">Demo analysis.</strong> The AI isn&rsquo;t connected yet, so these results come
        from simple keyword matching on what you shared, and images aren&rsquo;t looked at. Once the AI key is added, you&rsquo;ll get a much richer analysis.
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
      <ErrorState title="The analysis didn't finish" message={runError} action={<Button onClick={() => run(true)}>Try again</Button>} />
    </div>
  ) : null;

  if (!data.result) {
    return (
      <div className="max-w-xl">
        {demoBanner}
        {errorPanel}
        <div className="arch flex flex-col items-center bg-beige px-8 pb-10 pt-24 text-center">
          <p className="label-caps text-muted">Ready when you are</p>
          <p className="mt-4 font-display text-4xl leading-tight">Let&rsquo;s find the skills in what you&rsquo;ve done.</p>
          <p className="mt-4 text-sm leading-relaxed text-espresso-700">
            We&rsquo;ll look at your activities, answers, stories, files and links. Every skill comes with the evidence
            behind it, and you decide which ones to keep. We never add experience you didn&rsquo;t mention.
          </p>
          <Button size="lg" className="mt-8" onClick={() => run(false)}>
            Find my skills
          </Button>
        </div>
      </div>
    );
  }

  const { analysis, removedClaims, createdAt } = data.result;
  const decisions = data.review;
  const active = analysis.skills.filter((s) => decisions[s.id]?.status !== "removed");
  const removed = analysis.skills.filter((s) => decisions[s.id]?.status === "removed");
  const added = manualSkills(decisions);
  const confirmed = active.filter((s) => decisions[s.id]?.status === "confirmed").length + added.length;
  const toReview = active.length - confirmed;

  async function confirmAll() {
    for (const s of active) if (decisions[s.id]?.status !== "confirmed") if (!(await review({ action: "confirm", skillId: s.id }))) return;
  }

  return (
    <div>
      {demoBanner}
      {errorPanel}
      {data.stale ? (
        <Notice className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <span>You&rsquo;ve added or changed things since this analysis. Your decisions will be kept.</span>
          <Button variant="secondary" onClick={() => run(false)}>
            Update analysis
          </Button>
        </Notice>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <div className="rounded-[var(--radius-card)] bg-espresso p-8 text-ivory sm:p-10">
          <p className="label-caps text-terracotta">What we found</p>
          <p className="mt-4 text-lg leading-relaxed text-beige">{analysis.summary}</p>
        </div>
        <Card className="flex flex-col justify-center">
          <dl className="grid grid-cols-2 gap-6 text-center">
            <div>
              <dt className="label-caps text-muted">Confirmed</dt>
              <dd className="mt-2 text-5xl font-light text-sage-700">{confirmed}</dd>
            </div>
            <div>
              <dt className="label-caps text-muted">To review</dt>
              <dd className="mt-2 text-5xl font-light text-espresso">{toReview}</dd>
            </div>
          </dl>
          {toReview > 0 ? (
            <Button variant="secondary" className="mt-6" onClick={confirmAll}>
              Confirm all {toReview}
            </Button>
          ) : null}
        </Card>
      </div>

      <SkillsOverview analysis={analysis} decisions={decisions} />

      <p className="mt-12 max-w-3xl text-sm leading-relaxed text-muted">
        Check each skill. <strong className="font-semibold text-espresso">Confirm</strong> the ones that are right,{" "}
        <strong className="font-semibold text-espresso">edit</strong> the name or wording, and{" "}
        <strong className="font-semibold text-espresso">remove</strong> anything that doesn&rsquo;t fit. Only confirmed
        skills, and clearly labelled unconfirmed ones, go into your profile.
      </p>

      {reviewError ? (
        <p role="alert" className="mt-4 rounded-[var(--radius-control)] border border-danger/20 bg-danger-50 px-4 py-3 text-sm font-medium text-danger">
          {reviewError}
        </p>
      ) : null}

      <ul className="mt-6 grid gap-6 md:grid-cols-2">
        {active.map((skill) => (
          <li key={skill.id}>
            <SkillReviewCard skill={skill} decision={decisions[skill.id]} onAction={review} />
          </li>
        ))}
        {added.map((skill) => (
          <li key={skill.id}>
            <SkillReviewCard skill={skill} decision={decisions[skill.id]} onAction={review} addedByYou />
          </li>
        ))}
        <li>
          <AddSkillCard onAdd={review} />
        </li>
      </ul>

      {removed.length ? (
        <div className="mt-8">
          <button type="button" className="text-sm font-semibold text-muted hover:text-espresso" aria-expanded={showRemoved} onClick={() => setShowRemoved((v) => !v)}>
            {showRemoved ? "Hide" : "Show"} {removed.length} removed skill{removed.length === 1 ? "" : "s"}
          </button>
          {showRemoved ? (
            <ul className="mt-3 flex flex-wrap gap-2">
              {removed.map((s) => (
                <li key={s.id} className="inline-flex items-center gap-2 rounded-full border border-line bg-paper py-1.5 pl-4 pr-1.5 text-sm text-muted">
                  <span className="line-through">{decisions[s.id]?.name ?? s.name}</span>
                  <button type="button" className="rounded-full px-3 py-1 text-xs font-semibold text-terracotta-700 hover:bg-terracotta-50" onClick={() => review({ action: "reset", skillId: s.id })}>
                    Undo
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}

      {analysis.moreInfoRequests.length ? (
        <Card className="mt-10 border-gold/40 bg-gold-100/40 p-6 sm:p-8">
          <p className="label-caps text-gold-700">Help us find more</p>
          <p className="mt-3 text-sm leading-relaxed text-espresso-700">
            We didn&rsquo;t have enough detail to confirm some skills. Answering any of these in a short story could
            reveal more:
          </p>
          <ul className="mt-4 list-disc space-y-2 pl-5 text-espresso">
            {analysis.moreInfoRequests.map((q) => (
              <li key={q}>{q}</li>
            ))}
          </ul>
          <ButtonLink href="/experience/story" variant="secondary" className="mt-6">
            Add a story
          </ButtonLink>
        </Card>
      ) : null}

      <div className="mt-10 flex flex-col gap-4 border-t border-line pt-8 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-muted">
          Analysed {new Date(createdAt).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}.
          {removedClaims > 0
            ? ` We left out ${removedClaims} suggestion${removedClaims === 1 ? "" : "s"} we couldn't match to what you shared.`
            : " Every skill is matched to what you shared."}
        </p>
        <div className="flex flex-wrap gap-3">
          <ButtonLink href="/experience" variant="secondary">
            Add more experience
          </ButtonLink>
          <Button variant="secondary" onClick={() => run(true)}>
            Run again
          </Button>
        </div>
      </div>

      <div className="mt-8 flex flex-col gap-4 rounded-[var(--radius-card)] bg-sage-100 p-6 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm leading-relaxed text-sage-700">
          Next: bring your skills together with how you like to work, and see directions worth exploring.
        </p>
        <ButtonLink href="/insights">See my combined profile</ButtonLink>
      </div>
      <p className="mt-6 text-xs leading-relaxed text-muted">
        <Badge tone="neutral" className="mr-2">Key</Badge>
        <strong className="font-semibold">Demonstrated</strong>: shown in work you described, uploaded or connected.{" "}
        <strong className="font-semibold">Self-reported</strong>: based on what you ticked or told us.{" "}
        <strong className="font-semibold">AI-inferred</strong>: not shown yet, but the AI thinks it&rsquo;s within reach.
        No skill here is &ldquo;verified&rdquo;: the AI reads your evidence, it doesn&rsquo;t certify you. Confidence
        reflects the evidence you gave, not your ability, and likes or follower counts are never used.
      </p>
    </div>
  );
}
