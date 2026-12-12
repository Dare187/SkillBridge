"use client";

import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Check, CircleAlert, Lock, RefreshCw, ShieldCheck, X } from "lucide-react";
import { statusLabels } from "@/lib/integrations/platforms";
import type { ConnectionView, PlatformId, PlatformInfo } from "@/lib/integrations/types";
import { api, ApiError } from "@/lib/api-client";
import { cn } from "@/lib/cn";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

type ConnectData = { platforms: PlatformInfo[]; connections: ConnectionView[] };

const errorMessages: Record<string, string> = {
  denied: "You didn't grant permission, so nothing was connected. You can try again or add a link instead.",
  invalid_state: "That connection attempt expired or didn't start here. Please try again.",
  failed: "We couldn't connect that account. Please try again.",
  unavailable: "The platform isn't responding right now. Please try again later.",
  rate_limited: "The platform is limiting requests right now. Please try again later.",
  revoked: "Access was refused. Please try again.",
  not_available: "That connection isn't available yet.",
  guardian: "A parent or guardian needs to agree before you connect accounts.",
};

const statusTone = { available: "sage", not_configured: "neutral", approval_required: "gold", limited: "neutral", unavailable: "neutral" } as const;

export function AccountsCard({ onPreferLink }: { onPreferLink: (platform: PlatformId) => void }) {
  const params = useSearchParams();
  const [data, setData] = useState<ConnectData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState<PlatformId | null>(null);

  const load = useCallback(async () => {
    try {
      setData(await api<ConnectData>("/api/connect"));
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "We couldn't load your accounts.");
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial data load
    void load();
  }, [load]);

  const connected = params.get("connected");
  const importError = params.get("import_error");
  const connectError = params.get("connect_error");
  const label = (id: string | null) => data?.platforms.find((p) => p.id === id)?.label ?? "your account";

  return (
    <Card className="p-5 sm:p-7">
      <div className="flex items-start gap-4">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-sand text-terracotta-700">
          <Lock className="size-5" strokeWidth={1.6} aria-hidden />
        </span>
        <div>
          <h3 className="text-lg">Connect your accounts</h3>
          <p className="mt-1 text-sm leading-relaxed text-muted">
            Connections use each platform&rsquo;s official sign-in. We&rsquo;ll never ask for your password, we only read
            what you approve, and you can disconnect at any time.
          </p>
        </div>
      </div>

      <div aria-live="polite">
        {connected ? (
          <p className="mt-5 flex items-start gap-2 rounded-[var(--radius-control)] border border-sage/30 bg-sage-100 px-4 py-3 text-sm text-sage-700">
            <Check className="mt-0.5 size-4 shrink-0" aria-hidden />
            <span>
              {label(connected)} is connected.
              {importError ? ` We couldn't read your information yet (${errorMessages[importError] ?? "please try again"}). Use “Sync again” below.` : ""}
            </span>
          </p>
        ) : null}
        {connectError ? (
          <p role="alert" className="mt-5 flex items-start gap-2 rounded-[var(--radius-control)] border border-danger/20 bg-danger-50 px-4 py-3 text-sm text-danger">
            <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
            <span>
              {label(params.get("platform"))}: {errorMessages[connectError] ?? errorMessages.failed}
            </span>
          </p>
        ) : null}
        {error ? <p role="alert" className="mt-4 text-sm font-medium text-danger">{error}</p> : null}
      </div>

      {!data ? (
        <p className="mt-5 text-sm text-muted">Loading…</p>
      ) : (
        <ul className="mt-5 space-y-2">
          {data.platforms.map((p) => (
            <PlatformRow
              key={p.id}
              platform={p}
              connection={data.connections.find((c) => c.platform === p.id) ?? null}
              open={open === p.id}
              onToggle={() => setOpen(open === p.id ? null : p.id)}
              onChange={(connections) => setData({ ...data, connections })}
              onPreferLink={() => onPreferLink(p.id)}
            />
          ))}
        </ul>
      )}
    </Card>
  );
}

function PlatformRow({
  platform,
  connection,
  open,
  onToggle,
  onChange,
  onPreferLink,
}: {
  platform: PlatformInfo;
  connection: ConnectionView | null;
  open: boolean;
  onToggle: () => void;
  onChange: (c: ConnectionView[]) => void;
  onPreferLink: () => void;
}) {
  const [agreed, setAgreed] = useState(false);
  const [busy, setBusy] = useState<"sync" | "disconnect" | null>(null);
  const [confirmDisconnect, setConfirmDisconnect] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function sync() {
    setBusy("sync");
    setMessage(null);
    try {
      onChange((await api<{ connections: ConnectionView[] }>(`/api/connect/${platform.id}/sync`, { method: "POST" })).connections);
    } catch (e) {
      setMessage(e instanceof ApiError ? e.message : "Sync failed.");
    } finally {
      setBusy(null);
    }
  }

  async function disconnect() {
    setBusy("disconnect");
    setMessage(null);
    try {
      const res = await api<{ revoked: boolean; connections: ConnectionView[] }>(`/api/connect/${platform.id}`, { method: "DELETE" });
      onChange(res.connections);
      setConfirmDisconnect(false);
      if (!res.revoked) setMessage(`Disconnected and your imported data deleted. We couldn't reach ${platform.label} to remove our access there, so you can also remove SkillBridge in your ${platform.label} settings.`);
    } catch (e) {
      setMessage(e instanceof ApiError ? e.message : "We couldn't disconnect. Please try again.");
    } finally {
      setBusy(null);
    }
  }

  const initial = (
    <span aria-hidden className="flex size-8 shrink-0 items-center justify-center rounded-full bg-beige text-sm font-semibold text-espresso-700">
      {platform.label[0]}
    </span>
  );

  // Connected (or needing attention): only shown when a real authorisation happened.
  if (connection) {
    const healthy = connection.status === "connected";
    return (
      <li data-platform={platform.id} className={cn("rounded-[var(--radius-control)] border px-4 py-3", healthy ? "border-sage/40 bg-sage-100/40" : "border-gold/40 bg-gold-100/40")}>
        <div className="flex flex-wrap items-center gap-3">
          {initial}
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-medium text-espresso">
              {platform.label}
              {connection.displayName ? <span className="font-normal text-muted"> · {connection.displayName}</span> : null}
            </span>
            <Badge tone={healthy ? "sage" : "gold"} className="mt-0.5 px-2 py-0.5 text-[0.65rem]">
              {healthy ? "Connected" : "Needs reconnecting"}
            </Badge>
          </span>
          <div className="flex gap-1">
            {healthy ? (
              <Button variant="ghost" className="h-9 px-3" onClick={sync} loading={busy === "sync"} aria-label={`Sync ${platform.label} again`}>
                <RefreshCw className="size-3.5" aria-hidden /> Sync again
              </Button>
            ) : (
              <ConnectForm platform={platform.id} label="Reconnect" variant="secondary" />
            )}
            <Button variant="ghost" className="h-9 px-3 hover:text-danger" onClick={() => setConfirmDisconnect(true)} aria-label={`Disconnect ${platform.label}`}>
              <X className="size-3.5" aria-hidden /> Disconnect
            </Button>
          </div>
        </div>
        <p className="mt-2 text-xs leading-relaxed text-muted">
          {healthy
            ? connection.importedAt
              ? `${connection.itemCount} item${connection.itemCount === 1 ? "" : "s"} read for skill discovery.`
              : "Connected. Use “Sync again” to read your information."
            : connection.lastError}
          {connection.notes.map((n) => ` ${n}`)}
        </p>
        {confirmDisconnect ? (
          <div role="alertdialog" aria-label={`Disconnect ${platform.label}`} className="mt-3 rounded-[var(--radius-control)] border border-line bg-paper p-3 text-sm">
            <p>Disconnect {platform.label}? We&rsquo;ll remove our access and delete everything we imported from it.</p>
            <div className="mt-3 flex gap-2">
              <Button variant="secondary" className="h-9" onClick={disconnect} loading={busy === "disconnect"}>
                Disconnect and delete
              </Button>
              <Button variant="ghost" className="h-9" onClick={() => setConfirmDisconnect(false)}>
                Cancel
              </Button>
            </div>
          </div>
        ) : null}
        {message ? <p role="status" className="mt-2 text-xs text-espresso-700">{message}</p> : null}
      </li>
    );
  }

  const available = platform.status === "available";
  return (
    <li data-platform={platform.id} className="rounded-[var(--radius-control)] border border-line bg-paper px-4 py-3">
      <div className="flex flex-wrap items-center gap-3">
        {initial}
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-medium text-espresso">{platform.label}</span>
          <Badge tone={statusTone[platform.status]} className="mt-0.5 px-2 py-0.5 text-[0.65rem]">
            {statusLabels[platform.status]}
          </Badge>
        </span>
        {available ? (
          <Button variant="secondary" className="h-9 px-3" onClick={onToggle} aria-expanded={open}>
            Connect
          </Button>
        ) : (
          <button type="button" className="rounded px-2 py-1.5 text-xs font-semibold text-terracotta-700 hover:bg-terracotta-50" onClick={onPreferLink} aria-label={`Add a public ${platform.label} link instead`}>
            Add link
          </button>
        )}
      </div>
      {!available ? (
        <p className="mt-2 text-xs leading-relaxed text-muted">
          {platform.status === "not_configured" ? `${platform.label} connections are built but not switched on yet. ` : platform.note ? `${platform.note} ` : ""}
          {platform.fallback}
        </p>
      ) : null}
      {available && open ? (
        <div className="mt-4 rounded-[var(--radius-control)] border border-line bg-ivory/60 p-4 text-sm">
          <p className="flex items-center gap-2 font-semibold text-espresso">
            <ShieldCheck className="size-4 text-sage-700" aria-hidden /> What SkillBridge will read from {platform.label}
          </p>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-espresso-700">
            {platform.reads.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
          <p className="mt-3 font-semibold text-espresso">What it will never read or do</p>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-espresso-700">
            {platform.neverReads.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
          {platform.note ? <p className="mt-3 text-xs text-muted">{platform.note}</p> : null}
          <p className="mt-3 text-xs text-muted">
            We use this only to find your skills. You can disconnect at any time, which also deletes what we imported.
          </p>
          <label className="mt-4 flex items-start gap-3">
            <input type="checkbox" className="mt-1 size-4 accent-[var(--color-terracotta-700)]" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />
            <span>I agree to SkillBridge reading this information from my {platform.label} account.</span>
          </label>
          <div className="mt-4">
            <ConnectForm platform={platform.id} label={`Continue to ${platform.label}`} disabled={!agreed} />
          </div>
        </div>
      ) : null}
    </li>
  );
}

/** A real form POST: the server creates the OAuth state and redirects to the platform's own sign-in page. */
function ConnectForm({ platform, label, disabled, variant = "primary" }: { platform: PlatformId; label: string; disabled?: boolean; variant?: "primary" | "secondary" }) {
  const [submitting, setSubmitting] = useState(false);
  return (
    <form method="post" action={`/api/connect/${platform}/start`} onSubmit={() => setSubmitting(true)}>
      <Button type="submit" variant={variant} className={variant === "secondary" ? "h-9 px-3" : undefined} disabled={disabled} loading={submitting}>
        {label}
      </Button>
    </form>
  );
}
