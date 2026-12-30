"use client";
import { useCallback, useEffect, useState } from "react";
import { api, ApiError } from "@/lib/api-client";
import type { PathCard } from "@/lib/server/learn-service";
import { Badge } from "@/components/ui/badge";
import { Button, ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ErrorState, LoadingState } from "@/components/ui/status";
import { ProgressBar } from "./progress-bar";
import { RequestSkill } from "./request-skill";

export function SkillPicker() {
  const [paths, setPaths] = useState<PathCard[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      setPaths((await api<{ paths: PathCard[] }>("/api/learn")).paths);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "We couldn't load the skills.");
    }
  }, []);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial data load
    void load();
  }, [load]);

  if (error) return <ErrorState message={error} action={<Button onClick={load}>Try again</Button>} />;
  if (!paths) return <LoadingState message="Loading skills…" />;

  return (
    <>
    <ul className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
      {paths.map((p) => {
        const finished = p.started && p.done === p.steps;
        return (
          <li key={p.id} data-skill={p.id}>
            <Card className="flex h-full flex-col">
              <h2 className="font-display text-3xl">{p.name}</h2>
              <p className="mt-2 text-sm text-espresso-700">{p.summary}</p>
              {p.suggestedFor ? (
                <p className="mt-3">
                  <Badge tone="sage">Helps with: {p.suggestedFor}</Badge>
                </p>
              ) : null}
              <p className="mt-4 text-sm text-espresso">
                <strong className="font-semibold">About {p.days[p.minutesPerDay ?? 60]} days</strong>
                <span className="text-muted">
                  {" "}
                  at {p.minutesPerDay === 120 ? "2 hours" : p.minutesPerDay === 30 ? "30 minutes" : "1 hour"} a day · {p.steps} steps
                </span>
              </p>
              <div className="mt-auto pt-6">
                {p.started ? <ProgressBar done={p.done} total={p.steps} className="mb-5" /> : null}
                <ButtonLink href={`/learn/${p.id}`} variant={p.started && !finished ? "primary" : "secondary"}>
                  {finished ? "Look back" : p.started ? "Continue" : "See the steps"}
                </ButtonLink>
              </div>
            </Card>
          </li>
        );
      })}
    </ul>
    <RequestSkill />
    </>
  );
}
