"use client";

import { useState } from "react";
import { CircleCheck, FileText, Image as ImageIcon, Link2, ListChecks, MousePointerClick, PenLine, Pencil, Trash2 } from "lucide-react";
import type { Confidence, IdentifiedSkill, SkillDecision, SkillType } from "@/lib/skills/schema";
import type { SourceKind } from "@/lib/skills/sources";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, Input, Textarea } from "@/components/ui/field";
import { cn } from "@/lib/cn";

const confidenceInfo: Record<Confidence, { label: string; dots: number }> = {
  high: { label: "High confidence", dots: 3 },
  medium: { label: "Medium confidence", dots: 2 },
  low: { label: "Emerging", dots: 1 },
};

export function ConfidenceMeter({ level }: { level: Confidence }) {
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

export type ReviewAction =
  | { action: "confirm" | "remove" | "reset"; skillId: string }
  | { action: "edit"; skillId: string; name: string; explanation: string };

const typeInfo: Record<SkillType, { label: string; tone: "sage" | "gold" | "neutral" }> = {
  demonstrated: { label: "Demonstrated", tone: "sage" },
  "self-reported": { label: "Self-reported", tone: "gold" },
  potential: { label: "Potential", tone: "neutral" },
};

const sourceIcon: Record<SourceKind, typeof FileText> = {
  activity: MousePointerClick,
  answer: ListChecks,
  note: PenLine,
  entry: PenLine,
  document: FileText,
  image: ImageIcon,
  link: Link2,
};

export function SkillReviewCard({
  skill,
  decision,
  onAction,
}: {
  skill: IdentifiedSkill;
  decision: SkillDecision | undefined;
  onAction: (a: ReviewAction) => Promise<boolean>;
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

  return (
    <Card className={cn("flex h-full flex-col p-6", confirmed && "border-sage/50")}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="label-caps text-muted">{skill.category}</p>
          <h3 className="mt-2 text-xl">{name}</h3>
        </div>
        <div className="flex flex-col items-end gap-2">
          <Badge tone={type.tone}>{type.label}</Badge>
          <ConfidenceMeter level={skill.confidence} />
        </div>
      </div>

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
        <p className="mt-3 leading-relaxed text-espresso-700">{explanation}</p>
      )}

      <div className="mt-5 space-y-3 border-t border-line pt-5">
        <p className="label-caps text-terracotta-700">Why we think this</p>
        {skill.evidence.map((ev, i) => {
          const Icon = sourceIcon[ev.kind];
          return (
            <figure key={i} className="border-l-2 border-terracotta/60 pl-4">
              <blockquote className="text-sm leading-relaxed text-espresso">
                {ev.kind === "image" ? <span className="text-muted">What we saw: </span> : null}
                {ev.kind === "image" ? ev.quote : <>&ldquo;{ev.quote}&rdquo;</>}
              </blockquote>
              <figcaption className="mt-1 flex items-center gap-1.5 text-xs text-muted">
                <Icon className="size-3.5" aria-hidden />
                <span>
                  <span className="sr-only">Source: </span>
                  {ev.label}
                </span>
              </figcaption>
            </figure>
          );
        })}
      </div>

      <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-6">
        <p className={cn("flex items-center gap-1.5 text-sm font-medium", confirmed ? "text-sage-700" : "text-muted")} aria-live="polite">
          {confirmed ? <CircleCheck className="size-4" aria-hidden /> : null}
          {confirmed ? (decision?.name || decision?.explanation ? "Confirmed, edited by you" : "Confirmed") : "Not yet confirmed"}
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
