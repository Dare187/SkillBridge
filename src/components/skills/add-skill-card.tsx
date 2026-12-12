"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { skillCategories } from "@/lib/skills/schema";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, Input, Textarea } from "@/components/ui/field";
import type { ReviewAction } from "./skill-review-card";

/** Let people add a skill the analysis missed. It is saved as self-reported, never as verified. */
export function AddSkillCard({ onAdd }: { onAdd: (a: ReviewAction) => Promise<boolean> }) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState({ name: "", category: skillCategories[0] as string, explanation: "" });
  const [busy, setBusy] = useState(false);

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex h-full min-h-40 w-full flex-col items-center justify-center gap-2 rounded-[var(--radius-card)] border border-dashed border-line-strong bg-transparent p-6 text-center text-espresso-700 transition-colors hover:border-terracotta hover:bg-terracotta-50/50"
      >
        <Plus className="size-5 text-terracotta-700" aria-hidden />
        <span className="font-medium">Add a skill we missed</span>
        <span className="text-xs text-muted">It will show as added by you</span>
      </button>
    );
  }

  return (
    <Card className="p-6">
      <h3 className="text-xl">Add a skill</h3>
      <form
        className="mt-4 space-y-4"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          const ok = await onAdd({ action: "add", ...draft });
          setBusy(false);
          if (ok) {
            setDraft({ name: "", category: skillCategories[0], explanation: "" });
            setOpen(false);
          }
        }}
      >
        <Field label="Skill name" htmlFor="add-name">
          <Input id="add-name" value={draft.name} maxLength={60} placeholder="e.g. Customer service" onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
        </Field>
        <Field label="Category" htmlFor="add-category">
          <select
            id="add-category"
            value={draft.category}
            onChange={(e) => setDraft({ ...draft, category: e.target.value })}
            className="h-12 w-full rounded-[var(--radius-control)] border border-line bg-paper px-3 text-espresso focus:border-terracotta focus:outline-none focus:ring-4 focus:ring-terracotta-100"
          >
            {skillCategories.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </Field>
        <Field label="Where have you used it?" htmlFor="add-explanation" hint={`${draft.explanation.length}/500`}>
          <Textarea
            id="add-explanation"
            className="min-h-24"
            value={draft.explanation}
            maxLength={500}
            placeholder="e.g. I handle customer messages for my aunt's shop on WhatsApp."
            onChange={(e) => setDraft({ ...draft, explanation: e.target.value })}
          />
        </Field>
        <div className="flex gap-3">
          <Button type="submit" loading={busy}>
            Add skill
          </Button>
          <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
            Cancel
          </Button>
        </div>
      </form>
    </Card>
  );
}
