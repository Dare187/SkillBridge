"use client";
import { useEffect, useState, type FormEvent } from "react";
import { api, ApiError } from "@/lib/api-client";
import { PASSWORD_MIN } from "@/lib/auth/schema";
import { Button, ButtonLink } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { LoadingState, Notice } from "@/components/ui/status";

export function ResetForm() {
  /** undefined while the page loads, then the token or an empty string. */
  const [token, setToken] = useState<string>();
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldError, setFieldError] = useState<string | undefined>();

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the link's token is only readable in the browser
    setToken(window.location.hash.slice(1));
  }, []);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setFieldError(undefined);
    try {
      await api("/api/auth/reset", { method: "POST", body: { token, password } });
      window.history.replaceState(null, "", "/reset-password");
      setDone(true);
    } catch (err) {
      const field = err instanceof ApiError ? err.issues.find((i) => i.path === "password")?.message : undefined;
      if (field) setFieldError(field);
      else setError(err instanceof ApiError ? err.message : "Something went wrong. Please try again.");
      setBusy(false);
    }
  }

  if (token === undefined) return <LoadingState message="Loading…" />;
  if (done)
    return (
      <div role="status" className="space-y-5 text-espresso-700">
        <p className="font-display text-2xl text-espresso">Your password is changed.</p>
        {/* A full load on purpose: the header must drop any old sign-in. */}
        <a href="/login" className="font-semibold text-terracotta-700 underline underline-offset-4">
          Sign in with your new password
        </a>
      </div>
    );
  if (!token)
    return (
      <div className="space-y-5 text-espresso-700">
        <p>This link is incomplete. Open the full link from your email, or ask for a new one.</p>
        <ButtonLink href="/forgot-password">Get a new link</ButtonLink>
      </div>
    );

  return (
    <form onSubmit={submit} noValidate className="space-y-5">
      <Field label="New password" htmlFor="password" error={fieldError} hint={`At least ${PASSWORD_MIN} characters. A short sentence is easy to remember.`}>
        <Input id="password" type={show ? "text" : "password"} autoComplete="new-password" required minLength={PASSWORD_MIN} value={password} onChange={(e) => setPassword(e.target.value)} aria-invalid={!!fieldError || undefined} />
      </Field>
      <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm text-espresso">
        <input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} className="size-4 accent-terracotta-600" />
        Show password
      </label>
      {error ? (
        <Notice tone="terracotta" className="text-danger">
          <span role="alert">{error}</span>{" "}
          <a href="/forgot-password" className="font-semibold underline underline-offset-4">
            Get a new link
          </a>
        </Notice>
      ) : null}
      <Button type="submit" size="lg" className="w-full" loading={busy}>
        Save new password
      </Button>
    </form>
  );
}
