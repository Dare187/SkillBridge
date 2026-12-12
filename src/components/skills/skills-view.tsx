"use client";

import { useCallback, useEffect, useState } from "react";
import { api, ApiError } from "@/lib/api-client";
import type { Confidence, IdentifiedSkill, StoredSkillAnalysis } from "@/lib/skills/schema";
import { Badge } from "@/components/ui/badge";
import { Button, ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ErrorState, LoadingState, Notice } from "@/components/ui/status";
import { cn } from "@/lib/cn";

type SkillsResponse = { result: StoredSkillAnalysis | null; stale: boolean; ready?: boolean; mode: "live" | "demo" };

const progressMessages = [
  "Reading your story…",
  "Looking for skills in what you did…",
  "Matching each skill to your own words…",
  "Checking every quote against your story…",
];

const confidenceInfo: Record<Confidence, { label: string; dots: number }> = {
  high: { label: "High confidence", dots: 3 },
  medium: { label: "Medium confidence", dots: 2 },
  low: { label: "Emerging", dots: 1 },
};

function ConfidenceMeter({ level }: { level: Confidence }) {
  const { label, dots } = confidenceInfo[level];
  return (
    <span className="inline-flex items-center gap-2 text-xs font-medium text-sage-700">
      <span className="flex gap-1" aria-hidden>
        {[1, 2, 3].map((i) => (
          <span key={i} className={cn("h-1.5 w-4 rounded-full", i <= dots ? "bg-sage" : "bg-beige")} />
        ))}
      </span>
      {label}
    </span>
  );
}

function SkillCard({ skill }: { skill: IdentifiedSkill }) {
  return (
    <Card className="flex flex-col p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="label-caps text-muted">{skill.category}</p>
          <h3 className="mt-2 text-xl">{skill.name}</h3>
        </div>
        <ConfidenceMeter level={skill.confidence} />
      </div>
      <p className="mt-3 leading-relaxed text-espresso-700">{skill.explanation}</p>
      <div className="mt-5 space-y-3 border-t border-line pt-5">
        <p className="label-caps text-terracotta-700">Evidence from your story</p>
        {skill.evidence.map((ev, i) => (
          <figure key={i} className="border-l-2 border-terracotta/60 pl-4">
            <blockquote className="text-sm leading-relaxed text-espresso">&ldquo;{ev.quote}&rdquo;</blockquote>
            <figcaption className="mt-1 text-xs text-muted">
              {ev.entryTitle} · {ev.section}
            </figcaption>
          </figure>
        ))}
      </div>
    </Card>
  );
}

export function SkillsView() {
  const [data, setData] = useState<SkillsResponse | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [running, setRunning] = useState(false);
  const [runError, setRunError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);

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
        <p>We need a little more of your story before we can find your skills.</p>
        <ButtonLink href="/experience" className="mt-4">
          Finish your experience
        </ButtonLink>
      </Notice>
    );
  }

  const demoBanner =
    data.mode === "demo" ? (
      <Notice tone="gold" className="mb-8">
        <strong className="font-semibold">Demo analysis.</strong> The AI isn&rsquo;t connected yet, so these results come
        from simple keyword matching on your story. Once the AI key is added, you&rsquo;ll get a much richer analysis.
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
          <p className="mt-4 font-display text-4xl leading-tight">Let&rsquo;s find the skills in your story.</p>
          <p className="mt-4 text-sm leading-relaxed text-espresso-700">
            Every skill we find will come with the exact words from your story that show it. We never add experience
            you didn&rsquo;t mention.
          </p>
          <Button size="lg" className="mt-8" onClick={() => run(false)}>
            Find my skills
          </Button>
        </div>
      </div>
    );
  }

  const { analysis, removedClaims, createdAt } = data.result;
  const counts = {
    high: analysis.skills.filter((s) => s.confidence === "high").length,
    total: analysis.skills.length,
  };

  return (
    <div>
      {demoBanner}
      {errorPanel}
      {data.stale ? (
        <Notice className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <span>You&rsquo;ve changed your story since this analysis.</span>
          <Button variant="secondary" onClick={() => run(false)}>
            Update analysis
          </Button>
        </Notice>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <div className="rounded-[var(--radius-card)] bg-espresso p-8 text-ivory sm:p-10">
          <p className="label-caps text-terracotta">Your skills profile</p>
          <p className="mt-4 text-lg leading-relaxed text-beige">{analysis.summary}</p>
        </div>
        <Card className="flex flex-col justify-center">
          <dl className="grid grid-cols-2 gap-6 text-center">
            <div>
              <dt className="label-caps text-muted">Skills found</dt>
              <dd className="mt-2 text-5xl font-light text-espresso">{counts.total}</dd>
            </div>
            <div>
              <dt className="label-caps text-muted">High confidence</dt>
              <dd className="mt-2 text-5xl font-light text-sage-700">{counts.high}</dd>
            </div>
          </dl>
        </Card>
      </div>

      <div className="mt-6 grid gap-6 md:grid-cols-2">
        {analysis.skills.map((skill) => (
          <SkillCard key={skill.name} skill={skill} />
        ))}
      </div>

      <div className="mt-10 flex flex-col gap-4 border-t border-line pt-8 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-muted">
          Analysed {new Date(createdAt).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}.
          {removedClaims > 0
            ? ` We left out ${removedClaims} suggestion${removedClaims === 1 ? "" : "s"} we couldn't match to your own words.`
            : " Every skill is matched to your own words."}
        </p>
        <div className="flex flex-wrap gap-3">
          <ButtonLink href="/experience" variant="secondary">
            Edit my story
          </ButtonLink>
          <Button variant="secondary" onClick={() => run(true)}>
            Run again
          </Button>
        </div>
      </div>

      <Notice tone="sage" className="mt-8">
        Next up: career paths that combine these skills with how you like to work. That step is being built now.
      </Notice>
      <p className="mt-6 flex flex-wrap gap-2 text-xs text-muted">
        <Badge tone="neutral">Confidence</Badge> High means several clear examples, medium one clear example, emerging a
        brief mention. It reflects the evidence you gave, not your ability.
      </p>
    </div>
  );
}
