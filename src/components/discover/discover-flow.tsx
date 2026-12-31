"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, ArrowRight, Check, PenLine } from "lucide-react";
import { activities as catalog, activityGroups, followUpShown, getActivity } from "@/lib/activities/catalog";
import type { About } from "@/lib/about/schema";
import { NOTE_MAX, ownEntries, type ActivityAnswers } from "@/lib/activities/schema";
import type { Experience } from "@/lib/experience/schema";
import type { ProfileView } from "@/lib/server/profile-view";
import { api, ApiError } from "@/lib/api-client";
import { cn } from "@/lib/cn";
import { Button } from "@/components/ui/button";
import { Field, Textarea } from "@/components/ui/field";
import { ErrorState, LoadingState } from "@/components/ui/status";
import { activityIcons } from "./activity-icons";
import { OptionChips } from "./option-chips";
import { ConnectStep } from "./connect-step";
import { ReadyStep } from "./ready-step";
import { BasicsStep, type Basics } from "./basics-step";
import { BackgroundStep, type Background } from "./background-step";

const stepIds = ["basics", "background", "activities", "details", "connect", "ready"] as const;
type StepId = (typeof stepIds)[number];
const stepLabels: Record<StepId, string> = {
  basics: "About you",
  background: "Education",
  activities: "Activities",
  details: "Details",
  connect: "Connect",
  ready: "Discover",
};

/** Selected activities in catalog order, so the follow-up order is stable. */
const orderedSelection = (a: ActivityAnswers) => catalog.filter((act) => a.selected.includes(act.id));

export function DiscoverFlow() {
  const router = useRouter();
  const params = useSearchParams();
  const rawStep = params.get("step");
  // "interests" was the old name of the education and interests screen.
  const alias = rawStep === "interests" ? "background" : rawStep;
  const requested: StepId = stepIds.includes(alias as StepId) ? (alias as StepId) : "basics";
  // Opened from My Profile to change one thing: save and go straight back there.
  const fromProfile = params.get("from") === "profile";

  const [profile, setProfile] = useState<ProfileView | null>(null);
  const [answers, setAnswers] = useState<ActivityAnswers | null>(null);
  const [interests, setInterests] = useState<Experience["careerInterests"] | null>(null);
  const [basics, setBasics] = useState<Basics | null>(null);
  const [background, setBackground] = useState<Background | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);

  const load = useCallback(async () => {
    setLoadError(null);
    try {
      const p = await api<ProfileView>("/api/profile");
      setProfile(p);
      setAnswers(p.activities);
      setInterests(p.experience.careerInterests);
      setBasics({ name: p.about.name, ageBand: p.about.ageBand, location: p.about.location, situation: p.about.situation });
      setBackground({ educationLevel: p.about.educationLevel, fieldOfStudy: p.about.fieldOfStudy, qualification: p.about.qualification });
    } catch (e) {
      setLoadError(e instanceof ApiError ? e.message : "We couldn't load your answers.");
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial data load
    void load();
  }, [load]);

  const saveActivities = useCallback(async (value: ActivityAnswers) => {
    const res = await api<{ activities: ActivityAnswers }>("/api/profile/activities", { method: "PUT", body: value });
    setDirty(false);
    return res.activities;
  }, []);

  // Quietly save answers shortly after each change, so nothing is lost if the page is closed.
  useEffect(() => {
    if (!answers || !dirty) return;
    const t = setTimeout(() => void saveActivities(answers).catch(() => undefined), 900);
    return () => clearTimeout(t);
  }, [answers, dirty, saveActivities]);

  if (loadError) {
    return <ErrorState title="We couldn't load your answers" message={loadError} action={<Button onClick={load}>Try again</Button>} />;
  }
  if (!profile || !answers || !interests || !basics || !background) return <LoadingState message="Loading your answers…" />;

  const selected = orderedSelection(answers);
  // Steps can't be skipped ahead of their inputs: details need at least one activity.
  const step: StepId = requested === "details" && selected.length === 0 ? "activities" : requested;
  const detailIndex = Math.min(Math.max(Number(params.get("i") ?? 0) || 0, 0), Math.max(selected.length - 1, 0));
  const current = selected[detailIndex];

  const update = (next: ActivityAnswers) => {
    setDirty(true);
    setError(null);
    setAnswers(next);
  };

  function href(target: StepId | "profile", i = 0) {
    if (target === "profile") return "/profile";
    const keep = fromProfile ? "&from=profile" : "";
    return target === "details" ? `/experience?step=details&i=${i}${keep}` : `/experience?step=${target}${keep}`;
  }

  /** Save what this step changed, then move. Answers are kept when going back. */
  async function go(target: StepId | "profile", i = 0) {
    setSaving(true);
    setError(null);
    try {
      if (step === "activities" || step === "details") setAnswers(await saveActivities(answers!));
      if (step === "basics" && basics!.ageBand) {
        const { about } = await api<{ about: About }>("/api/profile/about", { method: "PUT", body: { ...basics, ageBand: basics!.ageBand } });
        setProfile({ ...profile!, about });
      }
      if (step === "background") {
        const res = await api<{ experience: Experience }>("/api/profile/experience", {
          method: "PUT",
          body: { ...profile!.experience, careerInterests: interests },
        });
        const { about } = await api<{ about: About }>("/api/profile/about", { method: "PUT", body: { basics: background } });
        setProfile({ ...profile!, experience: res.experience, about });
      }
      router.push(href(target, i));
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "We couldn't save your answers. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  let back: (() => void) | null = null;
  let next: { label: string; onClick: () => void; disabled?: boolean; hint?: string } | null = null;

  if (step === "basics") {
    next = {
      label: "Continue",
      onClick: () => go("background"),
      disabled: !basics.ageBand,
      hint: !basics.ageBand ? "Choose your age range to continue." : undefined,
    };
  } else if (step === "background") {
    back = () => go("basics");
    next = { label: "Continue", onClick: () => go("activities") };
  } else if (step === "activities") {
    back = () => go("background");
    const typed = ownEntries(answers);
    const total = selected.length + typed;
    next = {
      label: "Continue",
      // Cards have follow-up questions; typed entries don't, so with no cards ticked the details step is skipped.
      onClick: () => (selected.length ? go("details", 0) : go("connect")),
      disabled: total === 0,
      hint: total === 0 ? "Pick or type at least one thing to continue." : `${total} added`,
    };
  } else if (step === "details") {
    const needsNote = current?.id === "other" && !answers.notes.other?.trim();
    back = () => (detailIndex > 0 ? go("details", detailIndex - 1) : go("activities"));
    next = {
      label: detailIndex < selected.length - 1 ? "Next activity" : "Continue",
      onClick: () => (needsNote ? setError("Tell us briefly what you've done, or go back and untick this card.") : detailIndex < selected.length - 1 ? go("details", detailIndex + 1) : go("connect")),
    };
  } else if (step === "connect") {
    back = () => (selected.length ? go("details", Math.max(selected.length - 1, 0)) : go("activities"));
  } else {
    back = () => go("connect");
  }
  if (fromProfile && (step === "basics" || step === "background" || step === "activities")) {
    next = {
      label: "Save and back to profile",
      onClick: () => go("profile"),
      disabled: step === "basics" ? !basics.ageBand : step === "activities" ? selected.length + ownEntries(answers) === 0 : false,
    };
    back = null;
  }

  return (
    <div>
      <FlowProgress step={step} detail={step === "details" && selected.length > 1 ? { index: detailIndex, total: selected.length } : null} />

      <div className="mt-10">
        {step === "basics" ? (
          <BasicsStep value={basics} onChange={(v) => setBasics(v)} />
        ) : step === "background" ? (
          <BackgroundStep value={background} onChange={(v) => setBackground(v)} interests={interests} onInterestsChange={(v) => setInterests(v)} />
        ) : step === "activities" ? (
          <ActivitiesStep answers={answers} onChange={update} storyCount={countStories(profile.experience)} />
        ) : step === "details" && current ? (
          <DetailsStep key={current.id} activityId={current.id} answers={answers} onChange={update} />
        ) : step === "connect" ? (
          <ConnectStep
            about={profile.about}
            onAboutChange={(about) => setProfile({ ...profile, about })}
            onSkip={() => go(fromProfile ? "profile" : "ready")}
            onContinue={() => go(fromProfile ? "profile" : "ready")}
            busy={saving}
          />
        ) : (
          <ReadyStep />
        )}
      </div>

      {error ? (
        <p role="alert" className="mt-6 rounded-[var(--radius-control)] border border-danger/20 bg-danger-50 px-4 py-3 text-sm font-medium text-danger">
          {error}
        </p>
      ) : null}

      {step !== "connect" && step !== "ready" ? (
        <div className="sticky bottom-14 z-10 -mx-5 mt-10 border-t border-line bg-ivory/95 px-5 py-4 backdrop-blur sm:static sm:mx-0 sm:bg-transparent sm:px-0 sm:pt-7 sm:backdrop-blur-none">
          <div className="flex items-center justify-between gap-3">
            {back ? (
              <Button variant="ghost" onClick={back} disabled={saving}>
                <ArrowLeft className="size-4" aria-hidden /> Back
              </Button>
            ) : (
              <span />
            )}
            <div className="flex items-center gap-4">
              {next?.hint ? <p className="hidden text-sm text-muted sm:block" aria-live="polite">{next.hint}</p> : null}
              {next ? (
                <Button onClick={next.onClick} disabled={next.disabled} loading={saving}>
                  {saving ? "Saving…" : next.label} {saving ? null : <ArrowRight className="size-4" aria-hidden />}
                </Button>
              ) : null}
            </div>
          </div>
          {next?.hint ? <p className="mt-2 text-right text-xs text-muted sm:hidden">{next.hint}</p> : null}
        </div>
      ) : (
        <div className="mt-10 border-t border-line pt-7">
          <Button variant="ghost" onClick={back!} disabled={saving}>
            <ArrowLeft className="size-4" aria-hidden /> Back
          </Button>
        </div>
      )}
    </div>
  );
}

function countStories(e: Experience) {
  return e.education.length + e.formalWork.length + e.informalWork.length + e.hobbies.length + e.community.length + e.achievements.length;
}

function FlowProgress({ step, detail }: { step: StepId; detail: { index: number; total: number } | null }) {
  const index = stepIds.indexOf(step);
  return (
    <nav aria-label="Discovery steps">
      <ol className="grid grid-cols-6 gap-1.5 sm:gap-2">
        {stepIds.map((id, i) => (
          <li key={id} aria-current={i === index ? "step" : undefined}>
            <span className={cn("block h-1 rounded-full", i < index ? "bg-sage" : i === index ? "bg-terracotta" : "bg-beige")} />
            <span className={cn("label-caps mt-2 hidden text-[0.65rem] sm:block", i === index ? "text-terracotta-700" : i < index ? "text-sage-700" : "text-muted")}>
              {stepLabels[id]}
              <span className="sr-only">{i < index ? " (done)" : i === index ? " (current)" : ""}</span>
            </span>
          </li>
        ))}
      </ol>
      <p className="label-caps mt-3 text-[0.7rem] text-terracotta-700 sm:hidden">
        Step {index + 1} of {stepIds.length} · {stepLabels[step]}
      </p>
      {detail ? (
        <p className="mt-3 text-sm text-muted">
          Activity {detail.index + 1} of {detail.total}
        </p>
      ) : null}
    </nav>
  );
}

function ActivitiesStep({
  answers,
  onChange,
  storyCount,
}: {
  answers: ActivityAnswers;
  onChange: (a: ActivityAnswers) => void;
  storyCount: number;
}) {
  const toggle = (id: ActivityAnswers["selected"][number]) =>
    onChange({
      ...answers,
      selected: answers.selected.includes(id) ? answers.selected.filter((s) => s !== id) : [...answers.selected, id],
    });

  return (
    <section aria-labelledby="activities-title">
      <h2 id="activities-title" className="text-4xl sm:text-5xl">
        What have you done?
      </h2>
      <p className="mt-4 max-w-2xl leading-relaxed text-muted">
        Pick everything you&rsquo;ve done. Studying, side hustles, hobbies and helping out all count.
      </p>

      <div className="mt-8 space-y-8">
        {activityGroups.map((group) => {
          // The old "Other activities" card is kept only for people who already ticked it; typing below replaces it.
          const items = catalog.filter((act) => act.group === group.id && (act.id !== "other" || answers.selected.includes("other")));
          const own = answers.own?.[group.id] ?? "";
          const picked = items.filter((act) => answers.selected.includes(act.id)).length;
          return (
            <section key={group.id} aria-labelledby={`group-${group.id}`}>
              <div className="flex items-baseline justify-between gap-4">
                <h3 id={`group-${group.id}`} className="text-2xl">{group.label}</h3>
                {picked || own.trim() ? <span className="label-caps text-terracotta-700">{picked + (own.trim() ? 1 : 0)} added</span> : null}
              </div>
              <div className="mt-3 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                {items.map((act) => {
                  const on = answers.selected.includes(act.id);
                  const Icon = activityIcons[act.id];
                  return (
                <button
                  key={act.id}
                  type="button"
                  aria-pressed={on}
                  onClick={() => toggle(act.id)}
                  className={cn(
                    "group relative flex min-h-14 items-center gap-3 rounded-[var(--radius-card)] border px-4 py-3 text-left transition-[border-color,background-color,box-shadow] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-terracotta-100",
                    on
                      ? "border-terracotta bg-terracotta-50 shadow-[var(--shadow-soft)]"
                      : "border-line bg-paper hover:border-line-strong hover:shadow-[var(--shadow-soft)]",
                  )}
                >
                  <span
                    className={cn(
                      "flex size-9 shrink-0 items-center justify-center rounded-full transition-colors",
                      on ? "bg-terracotta text-paper" : "bg-sand text-terracotta-700 group-hover:bg-beige",
                    )}
                  >
                    <Icon className="size-5" strokeWidth={1.6} aria-hidden />
                  </span>
                  <span className={cn("flex-1 pr-6 font-medium leading-snug", on ? "text-terracotta-700" : "text-espresso")}>{act.label}</span>
                  <span
                    aria-hidden
                    className={cn(
                      "absolute right-4 top-1/2 flex size-5 -translate-y-1/2 items-center justify-center rounded-full border",
                      on ? "border-terracotta bg-terracotta text-paper" : "border-line-strong bg-paper",
                    )}
                  >
                    {on ? <Check className="size-3" strokeWidth={3} /> : null}
                  </span>
                </button>
                  );
                })}
              </div>
              <label htmlFor={`own-${group.id}`} className="sr-only">
                {group.label}: something not listed
              </label>
              <Textarea
                id={`own-${group.id}`}
                rows={1}
                maxLength={NOTE_MAX}
                value={own}
                placeholder={items.length ? "Something not listed? Type it here" : "Type anything else you've done"}
                className={cn("mt-2.5 min-h-12 resize-y py-3", own.trim() && "border-terracotta bg-terracotta-50/50")}
                onChange={(e) => onChange({ ...answers, own: { ...answers.own, [group.id]: e.target.value } })}
              />
            </section>
          );
        })}
      </div>

      <p className="mt-8 flex flex-wrap items-center gap-2 text-sm text-muted">
        <PenLine className="size-4 text-terracotta-700" aria-hidden />
        Prefer to describe a job, course or project in your own words?
        <Link href="/experience/story" className="font-semibold text-terracotta-700 underline-offset-4 hover:underline">
          {storyCount ? `Edit your stories (${storyCount})` : "Add a story"}
        </Link>
      </p>
    </section>
  );
}

function DetailsStep({
  activityId,
  answers,
  onChange,
}: {
  activityId: string;
  answers: ActivityAnswers;
  onChange: (a: ActivityAnswers) => void;
}) {
  const activity = getActivity(activityId)!;
  const Icon = activityIcons[activity.id];
  const note = answers.notes[activity.id] ?? "";
  const required = activity.id === "other";

  return (
    <section aria-labelledby="details-title">
      <div className="flex items-center gap-4">
        <span className="arch flex h-16 w-14 shrink-0 items-end justify-center bg-terracotta-deep pb-3 text-paper">
          <Icon className="size-6" strokeWidth={1.6} aria-hidden />
        </span>
        <div>
          <p className="label-caps text-terracotta-700">A little more detail</p>
          <h2 id="details-title" className="mt-1 text-3xl sm:text-4xl">
            {activity.label}
          </h2>
        </div>
      </div>
      <p className="mt-4 max-w-2xl text-sm leading-relaxed text-muted">
        {activity.followUps.length ? "Tap what fits. All optional." : "A sentence or two is enough."}
      </p>

      <div className="mt-8 space-y-8">
        {activity.followUps.filter((q) => followUpShown(q, answers.answers)).map((q) => (
          <OptionChips
            key={q.id}
            question={q}
            value={answers.answers[q.id] ?? []}
            onChange={(picked) => onChange({ ...answers, answers: { ...answers.answers, [q.id]: picked } })}
          />
        ))}

        {activity.notePrompt ? (
          <Field
            label={required ? "What have you done?" : "Anything to add?"}
            htmlFor={`note-${activity.id}`}
            hint={`${note.length}/${NOTE_MAX}${required ? "" : " · optional"}`}
          >
            <Textarea
              id={`note-${activity.id}`}
              className="min-h-24"
              value={note}
              maxLength={NOTE_MAX}
              placeholder={activity.notePrompt}
              aria-required={required}
              onChange={(e) => onChange({ ...answers, notes: { ...answers.notes, [activity.id]: e.target.value } })}
            />
          </Field>
        ) : null}
      </div>
    </section>
  );
}
