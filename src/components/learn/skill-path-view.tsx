"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Check, CirclePlay, ExternalLink, Lock } from "lucide-react";
import { api, ApiError } from "@/lib/api-client";
import { cn } from "@/lib/cn";
import { daysLabel } from "@/lib/learn/plan";
import { NOTE_MAX, NOTE_MIN, type MinutesPerDay, type Video } from "@/lib/learn/schema";
import { clock, videoLink } from "@/lib/learn/video-link";
import type { PathView, StepView } from "@/lib/server/learn-service";
import { Button, ButtonLink, buttonClasses } from "@/components/ui/button";
import { Card, Eyebrow } from "@/components/ui/card";
import { Field, Input, Textarea } from "@/components/ui/field";
import { ErrorState, LoadingState, Notice } from "@/components/ui/status";
import { ProgressBar } from "./progress-bar";
import { TimePicker } from "./time-picker";

const about = (m: number) => (m < 60 ? `About ${m} min` : `About ${Math.round((m / 60) * 10) / 10} ${m === 60 ? "hour" : "hours"}`);

export function SkillPathView({ skillId }: { skillId: string }) {
  const [path, setPath] = useState<PathView | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [minutes, setMinutes] = useState<MinutesPerDay>(60);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const show = (p: PathView) => {
    setPath(p);
    if (p.minutesPerDay) setMinutes(p.minutesPerDay);
  };

  const load = useCallback(async () => {
    setError(null);
    try {
      show((await api<{ path: PathView }>(`/api/learn?skill=${encodeURIComponent(skillId)}`)).path);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "We couldn't load this skill.");
    }
  }, [skillId]);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial data load
    void load();
  }, [load]);

  async function start(minutesPerDay: MinutesPerDay) {
    setSaving(true);
    setSaveError(null);
    try {
      show((await api<{ path: PathView }>("/api/learn", { method: "POST", body: { skillId, minutesPerDay } })).path);
    } catch (e) {
      setSaveError(e instanceof ApiError ? e.message : "That didn't save. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  if (error) return <ErrorState message={error} action={<Button onClick={load}>Try again</Button>} />;
  if (!path) return <LoadingState message="Loading your steps…" />;

  const finished = path.started && path.done === path.steps;

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_20rem] lg:items-start">
      <aside className="space-y-6 lg:order-2">
        <Card>
          <TimePicker
            value={minutes}
            days={path.days}
            disabled={saving}
            onChange={(m) => {
              setMinutes(m);
              if (path.started) void start(m);
            }}
          />
          {path.started ? <ProgressBar done={path.done} total={path.steps} className="mt-6" /> : null}
          {!path.started ? (
            <Button className="mt-6 w-full" loading={saving} onClick={() => start(minutes)}>
              Start this skill
            </Button>
          ) : null}
          {saveError ? <p role="alert" className="mt-3 text-sm text-danger">{saveError}</p> : null}
          <p className="mt-4 text-xs text-muted">Times are estimates. If you miss a day, carry on where you stopped.</p>
        </Card>
        <Card tone="sand">
          <p className="font-semibold text-espresso">Where you&rsquo;ll practise</p>
          <a href={path.app.url} target="_blank" rel="noreferrer" className="mt-2 inline-flex items-center gap-1.5 font-semibold text-terracotta-700 underline underline-offset-4">
            {path.app.name} <ExternalLink className="size-4" aria-label="(opens in a new tab)" />
          </a>
          <p className="mt-2 text-sm text-espresso-700">{path.app.note}</p>
        </Card>
        <Link href={path.roadmap ? "/roadmap" : "/learn"} className="inline-flex items-center gap-1.5 text-sm font-semibold text-terracotta-700 underline-offset-4 hover:underline">
          <ArrowLeft className="size-4" aria-hidden /> {path.roadmap ? "My roadmap" : "All skills"}
        </Link>
      </aside>

      <div className="lg:order-1">
        <div aria-live="polite">{message && !finished ? <Notice tone="sage" className="mb-6">{message}</Notice> : null}</div>
        {finished ? (
          <Notice tone="sage" className="mb-6">
            <p className="font-display text-2xl">You completed every step.</p>
            <p className="mt-2">You now have: {path.outcome.charAt(0).toLowerCase() + path.outcome.slice(1)}</p>
            {path.roadmap?.next ? (
              <ButtonLink href={`/learn/${path.roadmap.next.id}`} className="mt-4">
                Next skill: {path.roadmap.next.name}
              </ButtonLink>
            ) : (
              <ButtonLink href={path.roadmap ? "/roadmap" : "/learn"} variant="secondary" className="mt-4">
                {path.roadmap ? "Back to my roadmap" : "Pick another skill"}
              </ButtonLink>
            )}
          </Notice>
        ) : !path.started ? (
          <Notice className="mb-6">
            <strong className="font-semibold">At the end:</strong> {path.outcome}
          </Notice>
        ) : null}
        <ol className="space-y-4">
          {path.plan.map((s, i) => (
            <Step
              key={s.id}
              step={s}
              n={i + 1}
              skillId={path.id}
              canAddLink={path.canAddLink}
              onSent={(p, why) => {
                show(p);
                setMessage(`Step ${i + 1} completed. ${why}`);
              }}
            />
          ))}
        </ol>
      </div>
    </div>
  );
}

function Step({ step, n, skillId, canAddLink, onSent }: { step: StepView; n: number; skillId: string; canAddLink: boolean; onSent: (p: PathView, why: string) => void }) {
  const { open, sent, state } = step;
  const head = (
    <span className="flex items-start gap-4">
      <span
        className={cn(
          "flex size-9 shrink-0 items-center justify-center rounded-full border text-sm font-semibold",
          state === "done" ? "border-sage bg-sage-100 text-sage-700" : state === "current" ? "border-terracotta bg-terracotta-50 text-terracotta-700" : "border-line bg-sand text-muted",
        )}
      >
        {state === "done" ? <Check className="size-4" aria-label="Completed" /> : state === "locked" ? <Lock className="size-4" aria-label="Locked" /> : n}
      </span>
      <span className="min-w-0">
        <span className={cn("block text-lg font-semibold", state === "locked" ? "text-muted" : "text-espresso")}>{step.title}</span>
        <span className="block text-sm text-muted">
          {daysLabel(step.days)} · {about(step.minutes)}
        </span>
      </span>
    </span>
  );

  if (state === "locked" || !open)
    return (
      <li data-step={step.id} data-state={state} className="rounded-[var(--radius-card)] border border-line bg-sand/50 px-5 py-4">
        {head}
      </li>
    );

  if (state === "done")
    return (
      <li data-step={step.id} data-state={state}>
        <details className="rounded-[var(--radius-card)] border border-line bg-paper px-5 py-4">
          <summary className="cursor-pointer list-none">{head}</summary>
          <div className="mt-4 space-y-3 border-t border-line pt-4 text-sm text-espresso-700">
            <p className="whitespace-pre-line break-words">
              <strong className="font-semibold text-espresso">What you sent:</strong> {sent?.note}
            </p>
            {sent?.link ? (
              <a href={sent.link} target="_blank" rel="noreferrer nofollow" className="block break-all text-terracotta-700 underline underline-offset-4">
                {sent.link}
              </a>
            ) : null}
            <a href={open.resource.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-terracotta-700 underline underline-offset-4">
              Open the lesson again <ExternalLink className="size-4" aria-label="(opens in a new tab)" />
            </a>
          </div>
        </details>
      </li>
    );

  return (
    <li data-step={step.id} data-state={state}>
      <Card className="border-terracotta/40">
        {head}
        <div className="mt-6 space-y-7">
          <section>
            <Eyebrow>1. {open.resource.kind === "video" ? "Watch" : "Learn"}</Eyebrow>
            <p className="mt-2 text-espresso">
              {open.resource.title} <span className="text-muted">· {open.resource.provider}</span>
            </p>
            {open.resource.note ? <p className="mt-1 text-sm text-muted">{open.resource.note}</p> : null}
            <a href={open.resource.url} target="_blank" rel="noreferrer" data-testid="open-lesson" className={cn(buttonClasses({ variant: "accent" }), "mt-4")}>
              Open the {open.resource.kind} <ExternalLink aria-label="(opens in a new tab)" />
            </a>
            <VideoList videos={open.videos} />
          </section>
          <section>
            <Eyebrow>2. Do</Eyebrow>
            <p className="mt-2 text-espresso">{open.task}</p>
          </section>
          <ProofForm key={step.id} step={step} open={open} skillId={skillId} canAddLink={canAddLink} onSent={onSent} />
        </div>
      </Card>
    </li>
  );
}

/** Videos that teach the same thing, for people who'd rather watch and follow along. */
function VideoList({ videos }: { videos: Video[] }) {
  if (!videos.length) return null;
  return (
    <div className="mt-5" data-testid="videos">
      <p className="text-sm font-semibold text-espresso">Or learn it on YouTube</p>
      <ul className="mt-2 space-y-2">
        {videos.map((v) => (
          <li key={v.url + (v.start ?? "")}>
            <a href={videoLink(v)} target="_blank" rel="noreferrer" className="flex min-h-11 items-start gap-3 rounded-[var(--radius-control)] border border-line bg-paper px-4 py-3 text-sm hover:border-terracotta">
              <CirclePlay className="mt-0.5 size-5 shrink-0 text-terracotta-700" aria-hidden />
              <span className="min-w-0">
                <span className="block break-words font-medium text-espresso">{v.title}</span>
                <span className="block text-muted">
                  {v.channel}
                  {v.start ? ` · this step starts at ${clock(v.start)}` : ""}
                  <span className="sr-only"> (opens in a new tab)</span>
                </span>
              </span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}

function ProofForm({ step, open, skillId, canAddLink, onSent }: { step: StepView; open: NonNullable<StepView["open"]>; skillId: string; canAddLink: boolean; onSent: (p: PathView, why: string) => void }) {
  const [answer, setAnswer] = useState<number | null>(null);
  const [note, setNote] = useState("");
  const [link, setLink] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (note.trim().length < NOTE_MIN) return setError(`Write a little more about what you did (at least ${NOTE_MIN} characters).`);
    if (answer === null) return setError("Answer the quick question too.");
    setSending(true);
    setError(null);
    try {
      const res = await api<{ path: PathView; why: string }>("/api/learn/proof", { method: "POST", body: { skillId, stepId: step.id, answer, note, link } });
      onSent(res.path, res.why);
    } catch (err) {
      setError(err instanceof ApiError ? (err.issues[0]?.message ?? err.message) : "That didn't send. Please try again.");
      setSending(false);
    }
  }

  return (
    <form onSubmit={send} noValidate className="space-y-5">
      <Eyebrow>3. Send it in</Eyebrow>
      <Field label={open.proof} htmlFor={`note-${step.id}`}>
        <Textarea id={`note-${step.id}`} value={note} onChange={(e) => setNote(e.target.value)} maxLength={NOTE_MAX} />
      </Field>
      {canAddLink ? (
        <Field label="Link to your work (optional)" htmlFor={`link-${step.id}`} hint="A public or view-only link. Check it has no private information.">
          <Input id={`link-${step.id}`} inputMode="url" value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://" />
        </Field>
      ) : null}
      <fieldset>
        <legend className="text-sm font-semibold text-espresso">Quick question: {open.question}</legend>
        <div className="mt-3 space-y-2">
          {open.options.map((o, i) => (
            <label key={o} className={cn("flex min-h-11 cursor-pointer items-center gap-3 rounded-[var(--radius-control)] border px-4 py-2 text-sm", answer === i ? "border-terracotta bg-terracotta-50" : "border-line bg-paper")}>
              <input type="radio" name={`check-${step.id}`} checked={answer === i} onChange={() => setAnswer(i)} className="accent-terracotta" />
              {o}
            </label>
          ))}
        </div>
      </fieldset>
      {error ? <p role="alert" className="text-sm font-medium text-danger">{error}</p> : null}
      <Button type="submit" loading={sending}>
        Send and open next step
      </Button>
    </form>
  );
}
