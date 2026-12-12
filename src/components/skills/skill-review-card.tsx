"use client";

import { useState } from "react";
import { ShieldCheck, CircleCheck, FileText, Image as ImageIcon, Link2, ListChecks, MousePointerClick, PenLine, Pencil, Trash2 } from "lucide-react";
import { applicationInfo, applicationOf, type Confidence, type IdentifiedSkill, type SkillDecision, type SkillType } from "@/lib/skills/schema";
import type { SourceKind } from "@/lib/skills/sources";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, Input, Textarea } from "@/components/ui/field";
import { cn } from "@/lib/cn";

const confidenceInfo: Record<Confidence, { label: string; dots: number }> = {
  high: { label: "High confidence", dots: 3 },
  medium: { label: "Medium confidence", dots: 2 },
  low: { label: "Low confidence", dots: 1 },
};

export function ConfidenceMeter({ level, score }: { level: Confidence; score?: number | null }) {
  const { label, dots } = confidenceInfo[level];
  return (
    <span className="inline-flex items-center gap-2 text-xs font-medium text-sage-700">
      <span className="flex gap-1" aria-hidden>
        {[1, 2, 3].map((i) => (
          <span key={i} className={cn("h-1.5 w-4 rounded-full", i <= dots ? "bg-sage" : "bg-beige")} />
        ))}
      </span>
      {label}
      {score !== null && score !== undefined ? <span className="text-muted">· {score}/100</span> : null}
    </span>
  );
}

export type ReviewAction =
  | { action: "confirm" | "remove" | "reset"; skillId: string }
  | { action: "edit"; skillId: string; name: string; explanation: string }
  | { action: "add"; name: string; category: string; explanation: string };

const typeInfo: Record<SkillType, { label: string; tone: "sage" | "gold" | "neutral" }> = {
  demonstrated: { label: "Demonstrated", tone: "sage" },
  "self-reported": { label: "Self-reported", tone: "gold" },
  inferred: { label: "Potential", tone: "neutral" },
};

const sourceIcon: Record<SourceKind, typeof FileText> = {
  activity: MousePointerClick,
  answer: ListChecks,
  note: PenLine,
  entry: PenLine,
  document: FileText,
  image: ImageIcon,
  link: Link2,
  account: ShieldCheck,
};

const evidenceTypeLabel: Record<SourceKind, string> = {
  account: "account-supported",
  document: "document-supported",
  image: "portfolio-supported",
  entry: "described in your story",
  link: "profile-supported",
  activity: "self-reported",
  answer: "self-reported",
  note: "self-reported",
};

/** e.g. "Self-reported and profile-supported", from the kinds of evidence behind a skill. */
export function evidenceType(kinds: SourceKind[]): string {
  const labels = [...new Set(kinds.map((k) => evidenceTypeLabel[k]))];
  if (!labels.length) return "Added by you";
  const text = labels.length === 1 ? labels[0] : `${labels.slice(0, -1).join(", ")} and ${labels.at(-1)}`;
  return text[0].toUpperCase() + text.slice(1);
}

export function SkillReviewCard({
  skill,
  decision,
  onAction,
  addedByYou = false,
}: {
  skill: IdentifiedSkill;
  decision: SkillDecision | undefined;
  onAction: (a: ReviewAction) => Promise<boolean>;
  addedByYou?: boolean;
}) {
  const name = decision?.name ?? skill.name;
  const explanation = decision?.explanation ?? skill.explanation;
  const confirmed = decision?.status === "confirmed";
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState({ name, explanation });
  const [busy, setBusy] = useState(false);

  async function act(a: ReviewAction) {
    setBusy(true);
    const ok = await onAction(a);
    setBusy(false);
    return ok;
  }

  const type = typeInfo[skill.type];

  const [more, setMore] = useState(false);
  const [first, ...rest] = skill.evidence;
  const application = applicationInfo[applicationOf(skill)];

  return (
    <Card className={cn("flex h-full flex-col p-6", confirmed && "border-sage/50")}>
      <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
        <h3 className="text-xl">{name}</h3>
        <Badge tone={addedByYou ? "terracotta" : type.tone}>{addedByYou ? "Added by you" : type.label}</Badge>
      </div>
      {addedByYou ? null : (
        <div className="mt-2">
          <ConfidenceMeter level={skill.confidence} />
        </div>
      )}

      {editing ? (
        <form
          className="mt-4 space-y-4"
          onSubmit={async (e) => {
            e.preventDefault();
            if (await act({ action: "edit", skillId: skill.id, name: draft.name, explanation: draft.explanation })) setEditing(false);
          }}
        >
          <Field label="Skill name" htmlFor={`name-${skill.id}`}>
            <Input id={`name-${skill.id}`} value={draft.name} maxLength={60} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
          </Field>
          <Field label="In your words" htmlFor={`exp-${skill.id}`} hint={`${draft.explanation.length}/500`}>
            <Textarea
              id={`exp-${skill.id}`}
              className="min-h-24"
              value={draft.explanation}
              maxLength={500}
              onChange={(e) => setDraft({ ...draft, explanation: e.target.value })}
            />
          </Field>
          <div className="flex gap-3">
            <Button type="submit" loading={busy}>
              Save and confirm
            </Button>
            <Button type="button" variant="ghost" onClick={() => setEditing(false)}>
              Cancel
            </Button>
          </div>
        </form>
      ) : (
        <>
          <p className="mt-3 leading-relaxed text-espresso-700">{explanation}</p>
          {addedByYou ? (
            <p className="mt-3 text-sm text-muted">You added this yourself. Describe or upload work that shows it to make it stronger.</p>
          ) : first ? (
            <figure className="mt-4 border-l-2 border-terracotta/60 pl-4">
              <figcaption className="label-caps text-terracotta-700">Why we think this</figcaption>
              <blockquote className="mt-1 text-sm leading-relaxed text-espresso">
                {first.kind === "image" ? first.quote : <>&ldquo;{first.quote}&rdquo;</>}
              </blockquote>
            </figure>
          ) : null}

          {addedByYou ? null : (
            <button
              type="button"
              className="mt-3 self-start text-xs font-semibold text-terracotta-700 underline-offset-4 hover:underline"
              aria-expanded={more}
              onClick={() => setMore((v) => !v)}
            >
              {more ? "Hide details" : "Show details"}
            </button>
          )}
          {more ? (
            <div className="mt-3 space-y-3 rounded-[var(--radius-control)] bg-ivory/70 p-4 text-sm">
              <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
                <dt className="text-muted">Category</dt>
                <dd className="text-espresso">{skill.category}</dd>
                <dt className="text-muted">Level</dt>
                <dd className="capitalize text-espresso">{skill.level ?? "beginner"}</dd>
                <dt className="text-muted">How you used it</dt>
                <dd className="text-espresso" title={application.detail}>{application.label}</dd>
                {skill.confidenceScore !== null && skill.confidenceScore !== undefined ? (
                  <>
                    <dt className="text-muted">Confidence score</dt>
                    <dd className="text-espresso">{skill.confidenceScore}/100</dd>
                  </>
                ) : null}
                <dt className="text-muted">Based on</dt>
                <dd className="text-espresso">{evidenceType(skill.evidence.map((e) => e.kind))}</dd>
              </dl>
              {skill.transferableTo ? <p className="text-espresso-700"><span className="font-semibold">Also useful in: </span>{skill.transferableTo}</p> : null}
              {skill.nextStep ? <p className="text-sage-700"><span className="font-semibold">Next step: </span>{skill.nextStep}</p> : null}
              {skill.evidence.map((ev, i) => {
                const Icon = sourceIcon[ev.kind];
                return i === 0 && rest.length === 0 ? (
                  <p key={i} className="flex items-center gap-1.5 text-xs text-muted">
                    <Icon className="size-3.5" aria-hidden /> From: {ev.label}
                  </p>
                ) : (
                  <figure key={i} className="border-l-2 border-line-strong pl-3">
                    <blockquote className="text-espresso">{ev.kind === "image" ? ev.quote : <>&ldquo;{ev.quote}&rdquo;</>}</blockquote>
                    <figcaption className="mt-1 flex items-center gap-1.5 text-xs text-muted">
                      <Icon className="size-3.5" aria-hidden /> {ev.label}
                    </figcaption>
                  </figure>
                );
              })}
            </div>
          ) : null}
        </>
      )}

      <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-6">
        <p className={cn("flex items-center gap-1.5 text-sm font-medium", confirmed ? "text-sage-700" : "text-muted")} aria-live="polite">
          {confirmed ? <CircleCheck className="size-4" aria-hidden /> : null}
          {addedByYou ? "In your profile" : confirmed ? (decision?.name || decision?.explanation ? "Confirmed, edited by you" : "Confirmed") : "Not yet confirmed"}
        </p>
        {editing ? null : (
          <div className="flex gap-1">
            {confirmed ? null : (
              <Button variant="secondary" className="h-9 px-3" loading={busy} onClick={() => act({ action: "confirm", skillId: skill.id })} aria-label={`Confirm ${name}`}>
                <CircleCheck className="size-4" aria-hidden /> Confirm
              </Button>
            )}
            <Button
              variant="ghost"
              className="h-9 px-3"
              onClick={() => {
                setDraft({ name, explanation });
                setEditing(true);
              }}
              aria-label={`Edit ${name}`}
            >
              <Pencil className="size-4" aria-hidden /> Edit
            </Button>
            <Button variant="ghost" className="h-9 px-3 hover:text-danger" onClick={() => act({ action: "remove", skillId: skill.id })} aria-label={`Remove ${name}`}>
              <Trash2 className="size-4" aria-hidden /> Remove
            </Button>
          </div>
        )}
      </div>
    </Card>
  );
}
