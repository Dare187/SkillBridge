"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Check, CircleAlert, PenLine, Sparkles } from "lucide-react";
import { api, ApiError } from "@/lib/api-client";
import { ownEntries } from "@/lib/activities/schema";
import type { ConnectionView } from "@/lib/integrations/types";
import type { ProfileView } from "@/lib/server/profile-view";
import { cn } from "@/lib/cn";
import { AiNote } from "@/components/skills/ai-note";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ErrorState, LoadingState } from "@/components/ui/status";

/** Readiness problems point at a section; these are where each one is fixed. */
const fixHref: Record<string, string> = {
  overall: "/experience?step=activities",
  activities: "/experience?step=activities",
  about: "/experience?step=basics",
  careerInterests: "/experience?step=background",
};
/** Anything else is an unfinished story. */
const STORY_HREF = "/experience/story?back=ready";

/**
 * The last step of Discover Skills: what SkillBridge will read, an invitation to write in their own words,
 * and one clear button that starts the skill discovery.
 */
export function ReadyStep() {
  const router = useRouter();
  const [profile, setProfile] = useState<ProfileView | null>(null);
  const [connected, setConnected] = useState(0);
  const [cloudflare, setCloudflare] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [starting, setStarting] = useState(false);

  const load = useCallback(async () => {
    setError(null);
    try {
      const [p, c, s] = await Promise.all([
        api<ProfileView>("/api/profile"),
        api<{ connections: ConnectionView[] }>("/api/connect").catch(() => ({ connections: [] })),
        api<{ cloudflare?: boolean }>("/api/analysis/skills"),
      ]);
      setProfile(p);
      setCloudflare(!!s.cloudflare);
      setConnected(c.connections.filter((x) => x.status === "connected").length);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "We couldn't load your answers.");
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial data load
    void load();
  }, [load]);

  if (error) return <ErrorState message={error} action={<Button onClick={load}>Try again</Button>} />;
  if (!profile) return <LoadingState message="Gathering what you've shared…" />;

  const start = (ai: boolean) => {
    setStarting(true);
    router.push(ai ? "/skills?run=1" : "/skills?run=1&ai=0");
  };

  const e = profile.experience;
  const stories = e.education.length + e.formalWork.length + e.informalWork.length + e.hobbies.length + e.community.length + e.achievements.length;
  const cv = profile.uploads.filter((u) => u.kind === "cv").length;
  const portfolio = profile.uploads.filter((u) => u.kind === "portfolio").length;
  const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

  const activityTotal = profile.activities.selected.length + ownEntries(profile.activities);
  const extras = [cv && "CV", portfolio && plural(portfolio, "file"), profile.links.length && plural(profile.links.length, "link"), connected && plural(connected, "account")].filter(Boolean) as string[];

  const rows: Array<{ label: string; value: string; done: boolean; href: string }> = [
    { label: "About you", value: profile.about.ageBand ? "Done" : "Not filled in", done: !!profile.about.ageBand, href: "/experience?step=basics" },
    { label: "Activities", value: activityTotal ? plural(activityTotal, "activity", "activities") : "None yet", done: activityTotal > 0, href: "/experience?step=activities" },
    { label: "Your stories", value: stories ? plural(stories, "story", "stories") : "Optional", done: stories > 0, href: STORY_HREF },
    { label: "Files and links", value: extras.length ? extras.join(", ") : "Optional", done: extras.length > 0, href: "/experience?step=connect" },
  ];
  const { ready, problems } = profile.readiness;

  return (
    <section aria-labelledby="ready-title">
      <p className="label-caps text-terracotta-700">Last step</p>
      <h2 id="ready-title" className="mt-2 text-4xl sm:text-5xl">
        Ready to discover your skills
      </h2>
      <p className="mt-4 max-w-2xl leading-relaxed text-muted">We&rsquo;ll only use what you&rsquo;ve shared. You choose which skills to keep.</p>

      <div className="mt-10 grid gap-6 lg:grid-cols-[1.3fr_1fr]">
        <Card className="p-5 sm:p-7">
          <h3 className="text-2xl">What you&rsquo;ve shared</h3>
          <ul className="mt-4 divide-y divide-line">
            {rows.map((r) => (
              <li key={r.label} className="flex items-center gap-3 py-3">
                <span
                  aria-hidden
                  className={cn("flex size-6 shrink-0 items-center justify-center rounded-full", r.done ? "bg-sage text-paper" : "border border-line-strong bg-paper")}
                >
                  {r.done ? <Check className="size-3.5" strokeWidth={3} /> : null}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium text-espresso">{r.label}</span>
                  <span className="block truncate text-sm text-muted">{r.value}</span>
                </span>
                <Link href={r.href} className="shrink-0 rounded px-2 py-1 text-sm font-medium text-terracotta-700 underline-offset-4 hover:underline">
                  {r.done ? "Edit" : "Add"}
                  <span className="sr-only"> {r.label}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Card>

        <div className="flex flex-col gap-6">
          <Card className="bg-terracotta-50 p-5 sm:p-7">
            <span className="flex size-10 items-center justify-center rounded-full bg-paper text-terracotta-700">
              <PenLine className="size-5" strokeWidth={1.6} aria-hidden />
            </span>
            <h3 className="mt-4 text-2xl">Write about your experiences</h3>
            <p className="mt-2 text-sm leading-relaxed text-espresso-700">
              Optional, but a few sentences about a job, course or project gives the strongest results.
            </p>
            <Link href={STORY_HREF} className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-terracotta-700 underline-offset-4 hover:underline">
              {stories ? "Edit your stories" : "Write a story"} <ArrowRight className="size-4" aria-hidden />
            </Link>
          </Card>

          <div className="rounded-[var(--radius-card)] bg-espresso p-6 text-ivory sm:p-7">
            <p className="font-display text-3xl leading-tight">Find your skills</p>
            {ready ? (
              <p className="mt-2 text-sm leading-relaxed text-beige">Takes about a minute.</p>
            ) : (
              <ul className="mt-3 space-y-2 text-sm text-beige">
                {problems.map((p) => (
                  <li key={p.message} className="flex items-start gap-2">
                    <CircleAlert className="mt-0.5 size-4 shrink-0 text-terracotta" aria-hidden />
                    <span>
                      {p.message}{" "}
                      <Link href={fixHref[p.section] ?? STORY_HREF} className="font-semibold text-ivory underline underline-offset-4">
                        Fix this
                      </Link>
                    </span>
                  </li>
                ))}
              </ul>
            )}
            <Button
              size="lg"
              className="mt-6 w-full bg-terracotta text-espresso-900 hover:bg-terracotta-600 hover:text-paper"
              disabled={!ready}
              loading={starting}
              onClick={() => start(true)}
            >
              <Sparkles className="size-4" aria-hidden /> Discover my skills
            </Button>
            {cloudflare && ready ? <AiNote dark onWithoutAi={() => start(false)} /> : null}
          </div>
        </div>
      </div>
    </section>
  );
}
