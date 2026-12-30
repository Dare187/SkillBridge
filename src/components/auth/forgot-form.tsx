"use client";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { api, ApiError } from "@/lib/api-client";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { Notice } from "@/components/ui/status";

export function ForgotForm() {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [emailError, setEmailError] = useState<string | undefined>();

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setEmailError(undefined);
    try {
      await api("/api/auth/forgot", { method: "POST", body: { email } });
      setSent(true);
    } catch (err) {
      const field = err instanceof ApiError ? err.issues.find((i) => i.path === "email")?.message : undefined;
      if (field) setEmailError(field);
      else setError(err instanceof ApiError ? err.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  if (sent)
    return (
      <div role="status" className="space-y-4 text-espresso-700">
        <p className="font-display text-2xl text-espresso">Check your email.</p>
        <p>
          If <strong className="font-semibold text-espresso">{email}</strong> has a SkillBridge account, a link is on its way. It works for one hour. Look in your spam folder too.
        </p>
        <Button variant="secondary" onClick={() => setSent(false)}>
          Try another email
        </Button>
      </div>
    );

  return (
    <form onSubmit={submit} noValidate className="space-y-5">
      <Field label="Email address" htmlFor="email" error={emailError}>
        <Input id="email" type="email" inputMode="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} aria-invalid={!!emailError || undefined} />
      </Field>
      {error ? (
        <Notice tone="terracotta" className="text-danger">
          <span role="alert">{error}</span>
        </Notice>
      ) : null}
      <Button type="submit" size="lg" className="w-full" loading={busy}>
        Send the link
      </Button>
      <p className="border-t border-line pt-6 text-sm">
        <Link href="/login" className="font-semibold text-terracotta-700 underline decoration-terracotta/40 underline-offset-4 hover:decoration-current">
          Back to sign in
        </Link>
      </p>
    </form>
  );
}
