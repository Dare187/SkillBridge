"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, LogOut, Pencil, ShieldCheck, Trash2 } from "lucide-react";
import { api, ApiError } from "@/lib/api-client";
import { ageBands, educationLevels, isMinor, situations } from "@/lib/about/schema";
import type { ProfileView } from "@/lib/server/profile-view";
import type { Me } from "@/components/auth/auth-form";
import { Button, ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ErrorState, LoadingState, Notice } from "@/components/ui/status";

const labelOf = <T extends { id: string; label: string }>(list: readonly T[], id: string | null) => list.find((x) => x.id === id)?.label ?? null;

export function ProfileSettings() {
  const [data, setData] = useState<ProfileView | null>(null);
  const [me, setMe] = useState<Me | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const [profile, account] = await Promise.all([api<ProfileView>("/api/profile"), api<Me>("/api/auth/me")]);
      setData(profile);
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
  if (!data || !me) return <LoadingState message="Loading your profile…" />;

  const a = data.about;
  const rows: Array<[string, string | null]> = [
    ["Name", a.name || null],
    ["Age range", labelOf(ageBands, a.ageBand)],
    ["Location", a.location || null],
    ["Current situation", labelOf(situations, a.situation)],
    ["Education", labelOf(educationLevels, a.educationLevel)],
    ["Field of study", a.fieldOfStudy || null],
  ];
  const stories = Object.values(data.experience).filter(Array.isArray).reduce((n, list) => n + list.length, 0);
  const minor = isMinor(a.ageBand);

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {a.demo ? (
        <Notice tone="gold" className="lg:col-span-2">
          <strong className="font-semibold">You&rsquo;re viewing the fictional demo profile.</strong> Leaving the demo deletes Tunde&rsquo;s data and brings back your own profile, if you had one.
        </Notice>
      ) : null}

      {a.demo ? null : <AccountCard me={me} />}

      <Card className="p-6 sm:p-8">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-display text-3xl">About you</h2>
          <Link href="/experience?step=basics" className="inline-flex items-center gap-1 text-sm font-medium text-terracotta-700 hover:underline">
            <Pencil className="size-4" aria-hidden /> Edit
          </Link>
        </div>
        <dl className="mt-5 divide-y divide-line text-sm" data-testid="profile-details">
          {rows.map(([k, v]) => (
            <div key={k} className="flex justify-between gap-4 py-2.5">
              <dt className="text-muted">{k}</dt>
              <dd className="text-right text-espresso">{v ?? <span className="text-muted">Not given</span>}</dd>
            </div>
          ))}
        </dl>
        <Link href="/experience?step=background" className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-terracotta-700 hover:underline">
          Edit education and interests <ArrowRight className="size-4" aria-hidden />
        </Link>
        {minor ? (
          <p className="mt-4 flex items-start gap-2 text-sm text-espresso-700">
            <ShieldCheck className="mt-0.5 size-4 shrink-0 text-sage" aria-hidden />
            {a.guardianConsent ? `Guardian confirmation given by ${a.guardianConsent.guardianName}.` : "A parent or guardian needs to confirm before you share files or links."}
          </p>
        ) : null}
      </Card>

      <Card className="p-6 sm:p-8">
        <h2 className="font-display text-3xl">Your evidence</h2>
        <ul className="mt-5 space-y-2 text-sm text-espresso-700">
          <li>{data.activities.selected.length} activities selected</li>
          <li>{stories} written stories</li>
          <li>{data.links.length} public links</li>
          <li>{data.uploads.length} uploaded files</li>
        </ul>
        <p className="mt-4 text-sm text-muted">
          Disconnect an account, remove a link or delete a file at any time. Anything imported from it is removed from your skills too.
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <ButtonLink href="/experience?step=connect" variant="secondary">Manage connections and files</ButtonLink>
          <ButtonLink href="/experience?step=activities" variant="secondary">Edit activities</ButtonLink>
        </div>
      </Card>

      <Card className="p-6 sm:p-8">
        <h2 className="font-display text-3xl">Your career report</h2>
        <p className="mt-3 text-sm text-espresso-700">Everything in one place: skills with evidence, preferences, career paths, roadmap and next steps. Printable.</p>
        <ButtonLink href="/report" variant="secondary" className="mt-5">Open my report</ButtonLink>
      </Card>

      <Card className="border-danger/30 p-6 sm:p-8">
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
