"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, FileText, Link2, LogOut, Pencil, ShieldCheck, Trash2 } from "lucide-react";
import { api, ApiError } from "@/lib/api-client";
import { ageBands, educationLevels, isMinor, situations } from "@/lib/about/schema";
import { formatBytes, uploadRules } from "@/lib/connect/files";
import { linkTypes } from "@/lib/connect/links";
import type { ExperienceGroup } from "@/lib/profile/overview";
import type { ProfileView } from "@/lib/server/profile-view";
import type { Me } from "@/components/auth/auth-form";
import { cn } from "@/lib/cn";
import { Badge } from "@/components/ui/badge";
import { Button, ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ErrorState, LoadingState, Notice } from "@/components/ui/status";
import { ProofOfWorkCard } from "./proof-of-work-card";

type Overview = {
  started: boolean;
  skills: { total: number; confirmed: Array<{ id: string; name: string; type: string }>; toReview: number };
  preferences: { top: string[]; setting: string } | null;
  experience: ExperienceGroup[];
  activities: string[];
  interests: { areas: string[]; notes: string };
  careers: { chosen: string | null; paths: string[] };
  accounts: Array<{ platform: string; label: string; status: "connected" | "needs_reconnect" | "error" | "not_connected"; displayName: string | null; profileUrl: string | null }>;
  completeness: { done: number; total: number; percent: number; next: { label: string; href: string } | null };
};

const labelOf = <T extends { id: string; label: string }>(list: readonly T[], id: string | null) => list.find((x) => x.id === id)?.label ?? null;
const SKILLS_SHOWN = 12;
const accountStatus = {
  connected: { label: "Connected", tone: "sage" },
  needs_reconnect: { label: "Needs reconnecting", tone: "gold" },
  error: { label: "Problem", tone: "gold" },
  not_connected: { label: "Not connected", tone: "neutral" },
} as const;

function EditLink({ href, children, testId }: { href: string; children: React.ReactNode; testId?: string }) {
  return (
    <Link href={href} data-testid={testId} className="inline-flex items-center gap-1 text-sm font-medium text-terracotta-700 underline-offset-4 hover:underline">
      <Pencil className="size-4" aria-hidden /> {children}
    </Link>
  );
}

function Section({ title, action, children, testId, className }: { title: string; action?: React.ReactNode; children: React.ReactNode; testId?: string; className?: string }) {
  return (
    <Card className={cn("min-w-0 p-6 sm:p-8", className)} data-testid={testId}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-3xl">{title}</h2>
        {action}
      </div>
      {children}
    </Card>
  );
}

const Empty = ({ children }: { children: React.ReactNode }) => <p className="mt-4 text-sm text-muted">{children}</p>;

export function ProfileSettings() {
  const [data, setData] = useState<ProfileView | null>(null);
  const [me, setMe] = useState<Me | null>(null);
  const [overview, setOverview] = useState<Overview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [allSkills, setAllSkills] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const [p, o, account] = await Promise.all([
        api<ProfileView>("/api/profile"),
        api<Overview>("/api/profile/overview"),
        api<Me>("/api/auth/me"),
      ]);
      setData(p);
      setOverview(o);
      setMe(account);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "We couldn't load your profile.");
    }
  }, []);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial data load
    void load();
  }, [load]);

  async function deleteAll() {
    setDeleting(true);
    setDeleteError(null);
    try {
      await api("/api/profile", { method: "DELETE" });
      // A full reload on purpose: the header and every page must drop the deleted profile.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.assign("/");
    } catch (e) {
      setDeleteError(e instanceof ApiError ? e.message : "That didn't work. Please try again.");
      setDeleting(false);
    }
  }

  if (error) return <ErrorState message={error} action={<Button onClick={load}>Try again</Button>} />;
  if (!data || !overview || !me) return <LoadingState message="Loading your profile…" />;

  if (!overview.started) {
    return (
      <Notice className="max-w-xl">
        <p>You haven&rsquo;t started yet. Tell us a little about yourself and your profile will fill in as you go.</p>
        <ButtonLink href="/experience" className="mt-4">
          Start discovering my skills
        </ButtonLink>
      </Notice>
    );
  }

  const a = data.about;
  const rows: Array<[string, string | null]> = [
    ["Name", a.name || null],
    ["Age range", labelOf(ageBands, a.ageBand)],
    ["Location", a.location || null],
    ["Current situation", labelOf(situations, a.situation)],
  ];
  const minor = isMinor(a.ageBand);
  const subtitle = [a.location, labelOf(situations, a.situation)].filter(Boolean).join(" · ");
  const c = overview.completeness;
  const skills = overview.skills;
  const shownSkills = allSkills ? skills.confirmed : skills.confirmed.slice(0, SKILLS_SHOWN);
  const education = [labelOf(educationLevels, a.educationLevel), a.fieldOfStudy || null].filter(Boolean).join(" · ");

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {a.demo ? (
        <Notice tone="gold" className="lg:col-span-2">
          <strong className="font-semibold">You&rsquo;re viewing the fictional demo profile.</strong> Leaving the demo deletes Tunde&rsquo;s data and brings back your own profile, if you had one.
        </Notice>
      ) : null}

      {a.demo ? null : <AccountCard me={me} />}

      <div className="rounded-[var(--radius-card)] bg-espresso p-6 text-ivory sm:p-8 lg:col-span-2" data-testid="profile-header">
        <p className="label-caps text-terracotta">My profile</p>
        <p className="mt-2 font-display text-3xl text-ivory sm:text-4xl">{a.name || "Your profile"}</p>
        {subtitle ? <p className="mt-1 text-sm text-beige">{subtitle}</p> : null}
        <div className="mt-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
            <span data-testid="profile-completeness" className="font-semibold text-ivory">
              {c.done} of {c.total} parts filled in
            </span>
            {c.next ? (
              <Link href={c.next.href} className="inline-flex items-center gap-1 text-beige underline-offset-4 hover:underline">
                Next: {c.next.label.toLowerCase()} <ArrowRight className="size-4" aria-hidden />
              </Link>
            ) : (
              <span className="text-beige">All done</span>
            )}
          </div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-espresso-700" role="progressbar" aria-label="Profile filled in" aria-valuemin={0} aria-valuemax={100} aria-valuenow={c.percent}>
            <div className="h-full rounded-full bg-sage" style={{ width: `${c.percent}%` }} />
          </div>
        </div>
      </div>

      <Section title="About you" testId="profile-about" action={<EditLink href="/experience?step=basics&from=profile" testId="edit-about">Edit</EditLink>}>
        <dl className="mt-4 divide-y divide-line text-sm" data-testid="profile-details">
          {rows.map(([k, v]) => (
            <div key={k} className="flex justify-between gap-4 py-2.5">
              <dt className="text-muted">{k}</dt>
              <dd className="min-w-0 break-words text-right text-espresso">{v ?? <span className="text-muted">Not given</span>}</dd>
            </div>
          ))}
        </dl>
        {minor ? (
          <p className="mt-4 flex items-start gap-2 text-sm text-espresso-700">
            <ShieldCheck className="mt-0.5 size-4 shrink-0 text-sage" aria-hidden />
            {a.guardianConsent ? `Guardian confirmation given by ${a.guardianConsent.guardianName}.` : "A parent or guardian needs to confirm before you share files or links."}
          </p>
        ) : null}
      </Section>

      <Section title="Education and experience" testId="profile-experience" action={<EditLink href="/experience?step=background&from=profile">Edit education</EditLink>}>
        <p className="mt-4 text-sm text-espresso">
          <span className="text-muted">Education: </span>
          {education || <span className="text-muted">Not given</span>}
        </p>
        {overview.experience.length ? (
          <ul className="mt-4 space-y-3 text-sm">
            {overview.experience.map((g) => (
              <li key={g.key}>
                <p className="font-semibold text-espresso">{g.title}</p>
                <ul className="mt-1 space-y-1 text-espresso-700">
                  {g.entries.map((e, i) => (
                    <li key={i} className="break-words">
                      {e.title}
                      {e.organisation ? <span className="text-muted"> · {e.organisation}</span> : null}
                      {e.period ? <span className="text-muted"> · {e.period}</span> : null}
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        ) : null}
        {overview.activities.length ? (
          <div className="mt-4">
            <p className="text-sm font-semibold text-espresso">Things you do</p>
            <ul className="mt-2 flex flex-wrap gap-2">
              {overview.activities.map((t) => (
                <li key={t}>
                  <Badge tone="neutral">{t}</Badge>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
        {!overview.experience.length && !overview.activities.length ? <Empty>No experience added yet.</Empty> : null}
        <div className="mt-5 flex flex-wrap gap-4">
          <EditLink href="/experience?step=activities&from=profile">Edit activities</EditLink>
          <EditLink href="/experience/story?back=profile">Add or edit stories</EditLink>
        </div>
      </Section>

      <Section title="Your skills" testId="profile-skills" action={<EditLink href="/skills">Review</EditLink>}>
        {skills.total ? (
          <>
            <p className="mt-4 text-sm text-espresso-700">
              <span className="font-semibold text-espresso">{skills.confirmed.length} confirmed</span>
              {skills.toReview ? ` · ${skills.toReview} still to check` : ""}
            </p>
            {skills.confirmed.length ? (
              <ul className="mt-3 flex flex-wrap gap-2">
                {shownSkills.map((s) => (
                  <li key={s.id}>
                    <Badge tone="sage">
                      <Check className="mr-1 inline size-3" aria-hidden />
                      {s.name}
                    </Badge>
                  </li>
                ))}
              </ul>
            ) : (
              <Empty>Confirm the skills that are right for you, so they count.</Empty>
            )}
            {skills.confirmed.length > SKILLS_SHOWN ? (
              <button type="button" onClick={() => setAllSkills((v) => !v)} className="mt-3 text-sm font-semibold text-terracotta-700 underline-offset-4 hover:underline">
                {allSkills ? "Show fewer" : `Show all ${skills.confirmed.length}`}
              </button>
            ) : null}
          </>
        ) : (
          <>
            <Empty>No skills yet.</Empty>
            <ButtonLink href="/skills" variant="secondary" className="mt-4">
              Discover my skills
            </ButtonLink>
          </>
        )}
      </Section>

      <Section title="Work preferences" testId="profile-preferences" action={overview.preferences ? <EditLink href="/preferences">Redo</EditLink> : undefined}>
        {overview.preferences ? (
          <>
            <ul className="mt-4 space-y-1.5 text-sm text-espresso-700">
              {(overview.preferences.top.length ? overview.preferences.top : ["No strong preferences: you're open to many ways of working"]).map((t) => (
                <li key={t} className="flex items-start gap-2">
                  <Check className="mt-0.5 size-4 shrink-0 text-sage-700" aria-hidden />
                  {t}
                </li>
              ))}
            </ul>
            <p className="mt-3 text-sm text-espresso-700">
              <span className="text-muted">Best setting: </span>
              {overview.preferences.setting}
            </p>
          </>
        ) : (
          <>
            <Empty>Not done yet. It takes about two minutes.</Empty>
            <ButtonLink href="/preferences" variant="secondary" className="mt-4">
              Find my work preferences
            </ButtonLink>
          </>
        )}
      </Section>

      <Section title="Career interests" testId="profile-interests" action={<EditLink href="/experience?step=background&from=profile">Edit</EditLink>}>
        {overview.interests.areas.length ? (
          <ul className="mt-4 flex flex-wrap gap-2">
            {overview.interests.areas.map((t) => (
              <li key={t}>
                <Badge tone="terracotta">{t}</Badge>
              </li>
            ))}
          </ul>
        ) : (
          <Empty>No interest areas picked yet.</Empty>
        )}
        {overview.interests.notes ? <p className="mt-3 whitespace-pre-line break-words text-sm text-espresso-700">{overview.interests.notes}</p> : null}
        <div className="mt-4 space-y-1 text-sm">
          <p>
            <span className="text-muted">Chosen skill set: </span>
            {overview.careers.chosen ?? <span className="text-muted">Not chosen yet</span>}
          </p>
          {overview.careers.paths.length ? (
            <p className="text-espresso-700">
              <span className="text-muted">Your career paths: </span>
              {overview.careers.paths.join(", ")}
            </p>
          ) : null}
        </div>
        <Link href="/careers" className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-terracotta-700 underline-offset-4 hover:underline">
          My career paths <ArrowRight className="size-4" aria-hidden />
        </Link>
      </Section>

      <Section title="Connected accounts" testId="profile-accounts" action={<EditLink href="/experience?step=connect&from=profile">Manage</EditLink>}>
        <ul className="mt-4 divide-y divide-line text-sm">
          {overview.accounts.map((acc) => (
            <li key={acc.platform} data-account={acc.platform} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
              <span className="min-w-0 text-espresso">
                {acc.label}
                {acc.displayName ? <span className="text-muted"> · {acc.displayName}</span> : null}
              </span>
              <Badge tone={accountStatus[acc.status].tone}>{accountStatus[acc.status].label}</Badge>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-xs text-muted">We only read public information, and never ask for your passwords. Disconnecting removes what we imported.</p>
      </Section>

      <Section title="Links and files" testId="profile-files" action={<EditLink href="/experience?step=connect&from=profile">Manage</EditLink>}>
        {data.links.length ? (
          <ul className="mt-4 space-y-2 text-sm">
            {data.links.map((l) => (
              <li key={l.id} className="flex min-w-0 items-start gap-2">
                <Link2 className="mt-0.5 size-4 shrink-0 text-muted" aria-hidden />
                <span className="min-w-0">
                  <span className="text-muted">{linkTypes[l.type].label}: </span>
                  <a href={l.url} target="_blank" rel="noreferrer nofollow" className="break-all text-terracotta-700 underline underline-offset-4">
                    {l.url.replace(/^https?:\/\//, "")}
                  </a>
                </span>
              </li>
            ))}
          </ul>
        ) : null}
        {data.uploads.length ? (
          <ul className="mt-4 space-y-2 text-sm">
            {data.uploads.map((u) => (
              <li key={u.id} className="flex min-w-0 items-center justify-between gap-2 rounded-[var(--radius-control)] border border-line bg-paper px-3 py-2">
                <a href={`/api/uploads/${u.id}`} target="_blank" rel="noreferrer" className="flex min-w-0 items-center gap-2 text-espresso underline-offset-4 hover:underline">
                  <FileText className="size-4 shrink-0 text-muted" aria-hidden />
                  <span className="truncate">{u.name}</span>
                </a>
                <span className="shrink-0 text-xs text-muted">
                  {uploadRules[u.kind].label} · {formatBytes(u.sizeBytes)}
                </span>
              </li>
            ))}
          </ul>
        ) : null}
        {!data.links.length && !data.uploads.length ? <Empty>No links or files yet. A CV, portfolio or public link helps show what you can do.</Empty> : null}
        <p className="mt-3 text-xs text-muted">Only you can open your files.</p>
      </Section>

      <ProofOfWorkCard />

      <Section title="Your career report">
        <p className="mt-3 text-sm text-espresso-700">Everything in one place: skills with evidence, preferences, career paths, roadmap and next steps. Printable.</p>
        <ButtonLink href="/report" variant="secondary" className="mt-5">
          Open my report
        </ButtonLink>
      </Section>

      <Card className="min-w-0 border-danger/30 p-6 sm:p-8">
        <h2 className="font-display text-3xl">{a.demo ? "Leave the demo" : me.user ? "Delete my account" : "Delete my data"}</h2>
        {a.demo ? (
          <form action="/api/demo/exit" method="post" className="mt-5">
            <Button type="submit" variant="secondary">Leave the demo</Button>
          </form>
        ) : (
          <>
            <p className="mt-3 text-sm text-espresso-700">
              {me.user ? "Deletes your account and sign-in, and your " : "Deletes your "}answers, skills, careers, roadmap, proof of work, uploaded files and imported account data from SkillBridge, and disconnects every connected account. This can&rsquo;t be undone.
            </p>
            {confirming ? (
              <div className="mt-5 flex flex-wrap items-center gap-3" role="group" aria-label="Confirm deletion">
                <Button onClick={deleteAll} disabled={deleting} className="bg-danger hover:bg-danger/90">
                  <Trash2 className="mr-2 size-4" aria-hidden /> {deleting ? "Deleting…" : "Yes, delete everything"}
                </Button>
                <Button variant="secondary" onClick={() => setConfirming(false)} disabled={deleting}>Cancel</Button>
              </div>
            ) : (
              <Button variant="secondary" className="mt-5" onClick={() => setConfirming(true)}>
                <Trash2 className="mr-2 size-4" aria-hidden /> {me.user ? "Delete my account" : "Delete my data"}
              </Button>
            )}
            {deleteError ? <p role="alert" className="mt-3 text-sm text-danger">{deleteError}</p> : null}
          </>
        )}
      </Card>
    </div>
  );
}

/** Signed in: who and how, with sign out. Guest: an invitation to keep progress with an account. */
function AccountCard({ me }: { me: Me }) {
  const u = me.user;
  return (
    <Card tone={u ? "paper" : "sand"} className="p-6 sm:p-8 lg:col-span-2">
      <div className="flex flex-wrap items-center justify-between gap-5">
        <div>
          <h2 className="font-display text-3xl">{u ? "Your account" : "Keep your progress"}</h2>
          {u ? (
            <p className="mt-2 text-sm text-espresso-700" data-testid="account-email">
              Signed in as <strong className="font-semibold text-espresso">{u.email}</strong>
              {" · "}
              {u.google && u.hasPassword ? "Google and password" : u.google ? "Google sign-in" : "Email and password"}
            </p>
          ) : (
            <p className="mt-2 max-w-xl text-sm text-espresso-700">
              Right now your answers are saved only in this browser. Create a free account to keep them safe and open them on any device.
            </p>
          )}
        </div>
        {u ? (
          <form action="/api/auth/logout" method="post">
            <Button type="submit" variant="secondary">
              <LogOut aria-hidden /> Sign out
            </Button>
          </form>
        ) : (
          <div className="flex flex-wrap gap-3">
            <ButtonLink href="/signup?next=/profile">Create account</ButtonLink>
            <ButtonLink href="/login?next=/profile" variant="secondary">Sign in</ButtonLink>
          </div>
        )}
      </div>
    </Card>
  );
}
