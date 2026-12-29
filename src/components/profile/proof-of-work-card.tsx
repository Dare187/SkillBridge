"use client";

import { useEffect, useState } from "react";
import { Check, FileText } from "lucide-react";
import { api, ApiError } from "@/lib/api-client";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

type Completed = {
  id: string;
  title: string;
  summary: string;
  pathTitle: string;
  skills: string[];
  note: string;
  link: string | null;
  files: Array<{ id: string; name: string }>;
  completedAt: string | null;
};

/** Finished projects with proof. Everything here is self-reported: SkillBridge never marks it as verified. */
export function ProofOfWorkCard() {
  const [projects, setProjects] = useState<Completed[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api<{ projects: Completed[] }>("/api/projects/completed")
      .then((r) => setProjects(r.projects))
      .catch((e) => setError(e instanceof ApiError ? e.message : "We couldn't load your projects."));
  }, []);

  return (
    <Card className="p-6 sm:p-8" data-testid="profile-proof">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-display text-3xl">Your proof of work</h2>
        <p className="text-xs text-muted">Self-reported. Not verified by SkillBridge.</p>
      </div>
      {error ? <p role="alert" className="mt-4 text-sm text-danger">{error}</p> : null}
      {!projects && !error ? <p className="mt-4 text-sm text-muted">Loading…</p> : null}
      {projects && !projects.length ? (
        <>
          <p className="mt-4 text-sm text-espresso-700">Finished projects show here once you add proof and mark them done.</p>
          <ButtonLink href="/proof-of-work" variant="secondary" className="mt-5">Go to my projects</ButtonLink>
        </>
      ) : null}
      {projects?.length ? (
        <>
          <ul className="mt-5 space-y-4">
            {projects.map((p) => (
              <li key={p.id} data-completed-project className="rounded-[var(--radius-control)] border border-line bg-paper p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-display text-2xl leading-tight">{p.title}</p>
                    <p className="text-xs text-muted">
                      {p.pathTitle}
                      {p.completedAt ? ` · finished ${new Date(p.completedAt).toLocaleDateString(undefined, { dateStyle: "medium" })}` : ""}
                    </p>
                  </div>
                  <Badge tone="sage"><Check className="mr-1 inline size-3" aria-hidden />Done · self-reported</Badge>
                </div>
                {p.note ? <p className="mt-3 line-clamp-4 whitespace-pre-line text-sm leading-relaxed text-espresso-700">{p.note}</p> : null}
                {p.link ? (
                  <a href={p.link} target="_blank" rel="noreferrer nofollow" className="mt-2 block break-all text-sm text-terracotta-700 underline underline-offset-4">{p.link}</a>
                ) : null}
                {p.files.length ? (
                  <ul className="mt-2 flex flex-wrap gap-2">
                    {p.files.map((f) => (
                      <li key={f.id}>
                        <a href={`/api/uploads/${f.id}`} target="_blank" rel="noreferrer" className="inline-flex max-w-full items-center gap-1 rounded-full border border-line px-3 py-1 text-xs text-espresso hover:border-terracotta">
                          <FileText className="size-3.5 shrink-0" aria-hidden /><span className="truncate">{f.name}</span>
                        </a>
                      </li>
                    ))}
                  </ul>
                ) : null}
                {p.skills.length ? <p className="mt-3 text-xs text-muted">Skills: {p.skills.join(", ")}</p> : null}
              </li>
            ))}
          </ul>
          <ButtonLink href="/proof-of-work" variant="secondary" className="mt-5">Manage my projects</ButtonLink>
        </>
      ) : null}
    </Card>
  );
}
