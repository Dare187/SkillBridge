"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { Eye, EyeOff } from "lucide-react";
import { api, ApiError } from "@/lib/api-client";
import { PASSWORD_MIN, safeNext } from "@/lib/auth/schema";
import { Button, ButtonLink } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { LoadingState, Notice } from "@/components/ui/status";

type Mode = "login" | "signup";
export type Me = { user: { email: string; name: string | null; hasPassword: boolean; google: boolean } | null; googleEnabled: boolean };

/** Messages for errors that arrive in the URL (from the Google round trip). */
const urlErrors: Record<string, string> = {
  google_unavailable: "Google sign-in isn't switched on yet. Use your email and password for now.",
  google_expired: "That Google sign-in took too long or didn't start here. Please try again.",
  google_cancelled: "Google sign-in was cancelled. Nothing was changed.",
  google_failed: "We couldn't reach Google just now. Please try again.",
  google_email_unverified: "Google hasn't verified that email address, so we can't use it to sign in.",
  google_email_taken: "An account with this email already uses a password. Sign in with your email and password below.",
  guardian_required: "Under-18s need a parent's or guardian's agreement. Please create your account with the email form, with your guardian beside you.",
};

function GoogleMark() {
  return (
    <svg viewBox="0 0 18 18" aria-hidden className="size-[18px]">
      <path fill="#4285F4" d="M17.64 9.2c0-.64-.06-1.25-.16-1.84H9v3.48h4.84a4.14 4.14 0 0 1-1.8 2.72v2.26h2.92c1.7-1.57 2.68-3.88 2.68-6.62z" />
      <path fill="#34A853" d="M9 18c2.43 0 4.47-.8 5.96-2.18l-2.92-2.26c-.8.54-1.84.86-3.04.86-2.34 0-4.32-1.58-5.03-3.7H.96v2.33A9 9 0 0 0 9 18z" />
      <path fill="#FBBC05" d="M3.97 10.72A5.41 5.41 0 0 1 3.68 9c0-.6.1-1.18.29-1.72V4.95H.96A9 9 0 0 0 0 9c0 1.45.35 2.83.96 4.05l3.01-2.33z" />
      <path fill="#EA4335" d="M9 3.58c1.32 0 2.5.45 3.44 1.35l2.58-2.59A9 9 0 0 0 .96 4.95l3.01 2.33C4.68 5.16 6.66 3.58 9 3.58z" />
    </svg>
  );
}

export function AuthForm({ mode }: { mode: Mode }) {
  const params = useSearchParams();
  const next = safeNext(params.get("next"));
  const urlError = params.get("error");

  const [me, setMe] = useState<Me | null>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [under18, setUnder18] = useState(false);
  const [guardianName, setGuardianName] = useState("");
  const [guardianConfirmed, setGuardianConfirmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(urlError ? (urlErrors[urlError] ?? null) : null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    api<Me>("/api/auth/me")
      .then((m) => {
        // The landing page's start buttons lead to sign-up: someone already signed in goes straight on.
        if (mode === "signup" && m.user) window.location.replace(next);
        else setMe(m);
      })
      .catch(() => setMe({ user: null, googleEnabled: false }));
  }, [mode, next]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setFieldErrors({});
    try {
      const body = mode === "login" ? { email, password } : { name, email, password, under18, guardianName, guardianConfirmed };
      await api(`/api/auth/${mode}`, { method: "POST", body });
      // A full load on purpose: the header and every page must pick up the signed-in account.
      window.location.assign(next);
    } catch (err) {
      if (err instanceof ApiError) {
        const byField: Record<string, string> = {};
        for (const i of err.issues) byField[i.path] = i.message;
        if (byField.guardian_required) setUnder18(true);
        setFieldErrors(byField);
        const fieldLevel = ["name", "email", "password"].some((k) => byField[k]);
        setError(fieldLevel ? null : err.message);
      } else setError("Something went wrong. Please try again.");
      setBusy(false);
    }
  }

  if (!me) return <LoadingState message="Loading…" />;

  if (me.user) {
    return (
      <div className="space-y-5">
        <p className="text-espresso-700">
          You&rsquo;re signed in as <strong className="font-semibold text-espresso">{me.user.email}</strong>.
        </p>
        <div className="flex flex-wrap gap-3">
          <ButtonLink href={next}>Continue</ButtonLink>
          <form action="/api/auth/logout" method="post">
            <Button type="submit" variant="secondary">Sign out</Button>
          </form>
        </div>
      </div>
    );
  }

  const signup = mode === "signup";
  const switchHref = `${signup ? "/login" : "/signup"}${params.get("next") ? `?next=${encodeURIComponent(next)}` : ""}`;

  return (
    <div>
      {me.googleEnabled ? (
        <>
          <a
            href={`/api/auth/google/start?next=${encodeURIComponent(next)}`}
            className="flex h-12 w-full items-center justify-center gap-3 rounded-[var(--radius-pill)] border border-line-strong bg-paper text-sm font-medium text-espresso shadow-[var(--shadow-soft)] transition-colors hover:border-taupe-700 hover:bg-sand"
          >
            <GoogleMark /> Continue with Google
          </a>
          <div className="my-6 flex items-center gap-4 text-xs uppercase tracking-[0.16em] text-muted" aria-hidden>
            <span className="h-px flex-1 bg-line-strong" /> or with email <span className="h-px flex-1 bg-line-strong" />
          </div>
        </>
      ) : null}

      <form onSubmit={submit} noValidate className="space-y-5">
        {signup ? (
          <Field label="Your first name (optional)" htmlFor="name" error={fieldErrors.name}>
            <Input id="name" autoComplete="given-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} />
          </Field>
        ) : null}
        <Field label="Email address" htmlFor="email" error={fieldErrors.email}>
          <Input
            id="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            aria-invalid={!!fieldErrors.email || undefined}
            aria-describedby={fieldErrors.email ? "email-error" : undefined}
          />
        </Field>
        <Field label="Password" htmlFor="password" error={fieldErrors.password} hint={signup ? `At least ${PASSWORD_MIN} characters. A short sentence is easy to remember.` : undefined}>
          <div className="relative">
            <Input
              id="password"
              type={show ? "text" : "password"}
              autoComplete={signup ? "new-password" : "current-password"}
              required
              minLength={signup ? PASSWORD_MIN : undefined}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="pr-12"
              aria-invalid={!!fieldErrors.password || undefined}
              aria-describedby={fieldErrors.password ? "password-error" : undefined}
            />
            <button
              type="button"
              onClick={() => setShow((s) => !s)}
              aria-label={show ? "Hide password" : "Show password"}
              aria-pressed={show}
              className="absolute right-1.5 top-1/2 flex size-10 -translate-y-1/2 items-center justify-center rounded-full text-taupe-700 hover:bg-sand hover:text-espresso"
            >
              {show ? <EyeOff className="size-[18px]" aria-hidden /> : <Eye className="size-[18px]" aria-hidden />}
            </button>
          </div>
        </Field>

        {signup ? (
          <div className="rounded-[var(--radius-control)] border border-line bg-sand/60 p-4">
            <label className="flex cursor-pointer items-start gap-3 text-sm text-espresso">
              <input type="checkbox" checked={under18} onChange={(e) => setUnder18(e.target.checked)} className="mt-1 size-4 accent-terracotta-600" />
              <span>I&rsquo;m under 18</span>
            </label>
            {under18 ? (
              <div className="mt-4 space-y-4 border-t border-line pt-4">
                <p className="text-sm leading-relaxed text-espresso-700">
                  Please ask a parent or guardian to read this with you. SkillBridge keeps the answers you give so it can suggest skills and careers. You can delete everything at any time.
                </p>
                <Field label="Parent's or guardian's name" htmlFor="guardian" error={fieldErrors.guardian_required && guardianName.trim().length < 2 ? "Enter your parent's or guardian's name" : undefined}>
                  <Input id="guardian" value={guardianName} onChange={(e) => setGuardianName(e.target.value)} maxLength={80} />
                </Field>
                <label className="flex cursor-pointer items-start gap-3 text-sm text-espresso">
                  <input type="checkbox" checked={guardianConfirmed} onChange={(e) => setGuardianConfirmed(e.target.checked)} className="mt-1 size-4 accent-terracotta-600" />
                  <span>My parent or guardian agrees to me creating a SkillBridge account.</span>
                </label>
              </div>
            ) : null}
          </div>
        ) : null}

        {error ? (
          <Notice tone="terracotta" className="text-danger">
            <span role="alert">{error}</span>
          </Notice>
        ) : null}

        <Button type="submit" size="lg" className="w-full" loading={busy}>
          {signup ? "Create account" : "Sign in"}
        </Button>
      </form>

      {signup ? (
        <p className="mt-5 text-xs leading-relaxed text-muted">
          Anything you&rsquo;ve already done on this device is saved to your new account. We never sell your data, and you can delete your account from My Profile.
        </p>
      ) : (
        <p className="mt-5 text-sm">
          <Link href="/forgot-password" className="font-semibold text-terracotta-700 underline decoration-terracotta/40 underline-offset-4 hover:decoration-current">
            Forgot your password?
          </Link>
        </p>
      )}

      <p className="mt-8 border-t border-line pt-6 text-sm text-espresso-700">
        {signup ? "Already have an account?" : "New to SkillBridge?"}{" "}
        <Link href={switchHref} className="font-semibold text-terracotta-700 underline decoration-terracotta/40 underline-offset-4 hover:decoration-current">
          {signup ? "Sign in" : "Create an account"}
        </Link>
      </p>
    </div>
  );
}
