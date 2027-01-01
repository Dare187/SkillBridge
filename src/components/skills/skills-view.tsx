"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { api, ApiError } from "@/lib/api-client";
import { briefly } from "@/lib/dashboard/summary";
import { manualSkills, type SkillReview, type StoredSkillAnalysis } from "@/lib/skills/schema";
import { AddSkillCard } from "./add-skill-card";
import { AiNote } from "./ai-note";
import { Button, ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ErrorState, LoadingState, Notice } from "@/components/ui/status";

import { SkillReviewCard, type ReviewAction } from "./skill-review-card";
import { SkillsOverview } from "./skills-overview";
import { AnalysisSources } from "./analysis-sources";

type SkillsResponse = { result: StoredSkillAnalysis | null; review: SkillReview; stale: boolean; ready?: boolean; mode: "live" | "demo"; /** Cloudflare can read this person's answers. */ cloudflare?: boolean };

/** What to tell the person, with a short code that helps the SkillBridge team find the cause. */
const aiReason = (code = "") =>
  code === "daily-limit" ? "You've used today's 3 AI readings. Try again tomorrow." : code === "429" ? "It's busy or out of free readings for today. Try again later." : `Try again later. (Code: ${code || "unknown"})`;

export function SkillsView() {
  const [data, setData] = useState<SkillsResponse | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [running, setRunning] = useState(false);
  const [runError, setRunError] = useState<string | null>(null);
  const [reviewError, setReviewError] = useState<string | null>(null);
  const [showRemoved, setShowRemoved] = useState(false);
  const [showBreakdown, setShowBreakdown] = useState(false);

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

  // Arriving from "Discover my skills" (/skills?run=1): start the analysis once the saved state is known,
  // unless there is already an up-to-date result. The flag is removed so a refresh doesn't run it again.
  const autoRunChecked = useRef(false);
  useEffect(() => {
    if (autoRunChecked.current || !data) return;
    autoRunChecked.current = true;
    const params = new URLSearchParams(window.location.search);
    if (params.get("run") !== "1") return;
    const ai = params.get("ai") !== "0";
    window.history.replaceState(null, "", "/skills");
    if (data.ready !== false && (!data.result || data.stale || (data.cloudflare && ai !== (data.result.mode === "live")))) void run(false, ai);
  }, [data]);


  async function review(action: ReviewAction) {
    setReviewError(null);
    try {
      const res = await api<{ review: SkillReview }>("/api/analysis/skills/review", { method: "PUT", body: action });
      setData((d) => (d ? { ...d, review: res.review } : d));
      // New evidence changes what the analysis reads, so refresh to show the "update" prompt.
      if (action.action === "evidence") void load();
      return true;
    } catch (e) {
      setReviewError(e instanceof ApiError ? (e.issues[0]?.message ?? e.message) : "We couldn't save that. Please try again.");
      return false;
    }
  }

  async function run(force: boolean, ai = true) {
    setRunning(true);
    setRunError(null);
    try {
      setData(await api<SkillsResponse>("/api/analysis/skills", { method: "POST", body: { force, ai } }));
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
        {data.result?.aiBusy ? (
          <>
            <strong className="font-semibold">The AI couldn&rsquo;t answer</strong>, so these come from simple rules. {aiReason(data.result.aiCode)}
          </>
        ) : data.cloudflare && data.result ? (
          <>
            <strong className="font-semibold">These come from simple rules.</strong> AI can understand your own words better.
          </>
        ) : (
          <>
            <strong className="font-semibold">Sample results</strong> from simple rules.
          </>
        )}
        {data.cloudflare && data.result ? (
          <div>
            <button type="button" className="mt-2 font-semibold text-terracotta-700 underline underline-offset-4" onClick={() => run(true)}>
              {data.result.aiBusy ? "Try the AI again" : "Find my skills with AI"}
            </button>
            {data.result.aiBusy ? null : <p className="mt-2 text-xs text-muted">An AI run by Cloudflare, a US company, will read what you&rsquo;ve shared. We leave out phone numbers, emails and links.</p>}
          </div>
        ) : null}
      </Notice>
    ) : data.result?.aiBusy ? (
      <Notice tone="gold" className="mb-8">
        <strong className="font-semibold">The AI couldn&rsquo;t answer</strong>, so we kept your last results. {aiReason(data.result.aiCode)}
      </Notice>
    ) : null;

  if (running) {
    return (
      <div className="max-w-3xl">
        {demoBanner}
        <p role="status" aria-live="polite" className="font-display text-4xl">
          Finding the skills in what you&rsquo;ve done…
        </p>
        <p className="mt-2 text-sm text-muted">This takes about a minute.</p>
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
            We only use what you shared, and you choose which skills to keep.
          </p>
          <Button size="lg" className="mt-8" onClick={() => run(false)}>
            Discover my skills
          </Button>
          {data.cloudflare ? <AiNote onWithoutAi={() => run(false, false)} /> : null}
        </div>
        <details className="mt-6 text-sm">
          <summary className="cursor-pointer font-semibold text-terracotta-700">See what we&rsquo;ll read</summary>
          <div className="mt-4">
            <AnalysisSources running={false} />
          </div>
        </details>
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
          <div>
            <p>You&rsquo;ve added new information. Update your skills to include it. Your choices are kept.</p>
            {data.cloudflare ? <AiNote onWithoutAi={() => run(false, false)} /> : null}
          </div>
          <Button variant="secondary" onClick={() => run(false)}>
            Update analysis
          </Button>
        </Notice>
      ) : null}

      <div className="flex flex-col gap-5 rounded-[var(--radius-card)] bg-espresso p-6 text-ivory sm:flex-row sm:items-center sm:justify-between sm:p-8">
        <div className="max-w-2xl">
          <p className="font-display text-3xl leading-tight sm:text-4xl">
            We found {active.length + added.length} {active.length + added.length === 1 ? "skill" : "skills"}.
          </p>
          <p className="mt-2 text-beige">{briefly(analysis.summary)}</p>
          <p className="mt-3 text-sm text-beige">
            <span className="font-semibold text-ivory">{confirmed}</span> confirmed · <span className="font-semibold text-ivory">{toReview}</span> to check
          </p>
        </div>
        {toReview > 0 ? (
          <Button className="shrink-0 bg-terracotta text-espresso-900 hover:bg-terracotta-600 hover:text-paper" onClick={confirmAll}>
            Confirm all {toReview}
          </Button>
        ) : null}
      </div>

      <p className="mt-8 text-sm text-muted">Keep the skills that are right, edit any wording, and remove anything that doesn&rsquo;t fit.</p>

      {reviewError ? (
        <p role="alert" className="mt-4 rounded-[var(--radius-control)] border border-danger/20 bg-danger-50 px-4 py-3 text-sm font-medium text-danger">
          {reviewError}
        </p>
      ) : null}

      <ul className="mt-4 grid grid-cols-1 gap-5 md:grid-cols-2">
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
          <p className="label-caps text-gold-700">Want to find more skills?</p>
          <p className="mt-3 text-sm leading-relaxed text-espresso-700">Tell us about one of these in a short story:</p>
          <ul className="mt-4 list-disc space-y-2 pl-5 text-espresso">
            {analysis.moreInfoRequests.slice(0, 3).map((q) => (
              <li key={q}>{q}</li>
            ))}
          </ul>
          <ButtonLink href="/experience/story" variant="secondary" className="mt-6">
            Add a story
          </ButtonLink>
        </Card>
      ) : null}

      <div className="mt-10 flex flex-col gap-4 rounded-[var(--radius-card)] bg-sage-100 p-6 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm leading-relaxed text-sage-700">Next: see where your skills can take you.</p>
        <ButtonLink href="/insights">Continue</ButtonLink>
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
        <Link href="/experience" className="font-semibold text-terracotta-700 underline-offset-4 hover:underline">
          Add more experience
        </Link>
        <button type="button" className="font-semibold text-terracotta-700 underline-offset-4 hover:underline" onClick={() => run(true)}>
          Run again
        </button>
        <button type="button" className="font-semibold text-muted underline-offset-4 hover:text-espresso hover:underline" aria-expanded={showBreakdown} onClick={() => setShowBreakdown((v) => !v)}>
          {showBreakdown ? "Hide full breakdown" : "See full breakdown"}
        </button>
      </div>

      {showBreakdown ? (
        <div>
          <SkillsOverview analysis={analysis} decisions={decisions} />
          <p className="mt-6 text-xs leading-relaxed text-muted">
            <strong className="font-semibold">Demonstrated</strong>: shown in work you described, uploaded or connected.{" "}
            <strong className="font-semibold">Self-reported</strong>: based on what you ticked or told us.{" "}
            <strong className="font-semibold">Potential</strong>: not shown yet, but within reach. Confidence reflects your evidence, not your ability.
            Analysed {new Date(createdAt).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}.
            {removedClaims > 0 ? ` We left out ${removedClaims} suggestion${removedClaims === 1 ? "" : "s"} we couldn't match to what you shared.` : ""}
          </p>
        </div>
      ) : null}
    </div>
  );
}
