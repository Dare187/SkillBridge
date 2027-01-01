"use client";

import { useEffect, useState } from "react";
import { Bot, FileText, ListChecks, Link2, MessageSquareText, PenLine, ShieldCheck, UserCheck } from "lucide-react";
import { api } from "@/lib/api-client";
import { cn } from "@/lib/cn";

type Group = { key: string; label: string; items: string[]; note: string };
type Sources = { groups: Group[]; engine: { kind: "ai" | "cloudflare" | "rules"; label: string }; excluded: string[] };

const icons = { activities: ListChecks, answers: MessageSquareText, stories: PenLine, files: FileText, links: Link2, accounts: UserCheck } as const;

/**
 * What the analysis reads, shown before and during the run. While running it says only what is true:
 * the request is in progress with this engine. It never pretends to tick off steps it can't see.
 */
export function AnalysisSources({ running, compact = false }: { running: boolean; compact?: boolean }) {
  const [data, setData] = useState<Sources | null>(null);
  useEffect(() => {
    let live = true;
    api<Sources>("/api/analysis/skills/sources")
      .then((d) => live && setData(d))
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, []);
  if (!data) return null;
  const total = data.groups.reduce((n, g) => n + g.items.length, 0);

  return (
    <section aria-label="What we analyse" data-testid="analysis-sources" className={cn("rounded-[var(--radius-card)] border border-line bg-paper p-5 text-left", compact && "p-4")}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm font-semibold text-espresso">
          {running ? "Analysing" : "What we'll analyse"}: {total} piece{total === 1 ? "" : "s"} of information
        </p>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-sand px-3 py-1 text-xs text-espresso-700" data-engine={data.engine.kind}>
          <Bot className="size-3.5" aria-hidden /> {data.engine.label}
        </span>
      </div>
      {running ? (
        <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-beige" role="progressbar" aria-label="Analysis in progress" aria-busy="true">
          <div className="h-full w-1/3 animate-[slide_1.6s_ease-in-out_infinite] rounded-full bg-terracotta" />
        </div>
      ) : null}
      <ul className="mt-4 grid gap-3 sm:grid-cols-2">
        {data.groups.map((g) => {
          const Icon = icons[g.key as keyof typeof icons] ?? ListChecks;
          return (
            <li key={g.key} className="rounded-[var(--radius-control)] bg-ivory p-3 text-sm">
              <p className="flex items-center gap-2 font-semibold text-espresso">
                <Icon className="size-4 text-terracotta-700" aria-hidden /> {g.label} <span className="font-normal text-muted">({g.items.length})</span>
              </p>
              {compact ? null : (
                <ul className="mt-1 space-y-0.5 text-xs text-espresso-700">
                  {g.items.slice(0, 4).map((i, n) => (
                    <li key={n} className="truncate">· {i}</li>
                  ))}
                  {g.items.length > 4 ? <li className="text-muted">and {g.items.length - 4} more</li> : null}
                </ul>
              )}
              <p className="mt-1 text-xs text-muted">{g.note}</p>
            </li>
          );
        })}
      </ul>
      {data.excluded.length ? (
        <ul className="mt-4 space-y-1 text-xs text-muted">
          {data.excluded.map((e) => (
            <li key={e} className="flex gap-2">
              <ShieldCheck className="size-3.5 shrink-0 text-sage-700" aria-hidden /> Not used as evidence: {e}
            </li>
          ))}
        </ul>
      ) : null}
      <p className="mt-4 text-xs text-muted">
        {data.engine.kind === "cloudflare"
          ? "What you typed, ticked and uploaded as text is read by an AI model run by Cloudflare, without phone numbers, emails, links or connected accounts. Every quote is then checked against your own words before anything is shown."
          : data.engine.kind === "ai"
          ? "The AI turns this into skills with evidence. Every quote is then checked against your own words before anything is shown."
          : "The AI key isn't connected, so prepared rules match keywords in what you shared. Results are labelled as demo analysis."}
      </p>
    </section>
  );
}
