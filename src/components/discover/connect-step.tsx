"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { FileText, Image as ImageIcon, Link2, Loader, Lock, ShieldCheck, Trash2, Upload, X } from "lucide-react";
import { canShareEvidence, isMinor, type About } from "@/lib/about/schema";
import { formatBytes, uploadRules, type UploadKind } from "@/lib/connect/files";
import { linkTypes, MAX_LINKS, socialPlatforms, validatePublicLink, type LinkType, type PublicLink } from "@/lib/connect/links";
import type { UploadView } from "@/lib/server/uploads";
import { api, ApiError } from "@/lib/api-client";
import { cn } from "@/lib/cn";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/field";
import { LoadingState } from "@/components/ui/status";

type Pending = { key: string; kind: UploadKind; name: string; progress: number; error?: string };

const extOk = (kind: UploadKind, name: string) => {
  const ext = name.toLowerCase().split(".").pop() ?? "";
  const normal = ext === "jpeg" ? "jpg" : ext;
  return (uploadRules[kind].types as readonly string[]).includes(normal);
};

/** Upload with real progress (fetch has no upload progress events). */
function uploadFile(kind: UploadKind, file: File, onProgress: (pct: number) => void): Promise<{ uploads: UploadView[] }> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/uploads");
    xhr.responseType = "json";
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(Math.round((e.loaded / e.total) * 100));
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) resolve(xhr.response);
      else reject(new Error(xhr.response?.error?.message ?? "The upload failed. Please try again."));
    };
    xhr.onerror = () => reject(new Error("We couldn't reach SkillBridge. Check your connection and try again."));
    const form = new FormData();
    form.append("kind", kind);
    form.append("file", file);
    xhr.send(form);
  });
}

export function ConnectStep({
  about,
  onAboutChange,
  onContinue,
  onSkip,
  busy,
}: {
  about: About;
  onAboutChange: (about: About) => void;
  onContinue: () => void;
  onSkip: () => void;
  busy: boolean;
}) {
  const allowed = canShareEvidence(about);
  const [uploads, setUploads] = useState<UploadView[] | null>(null);
  const [links, setLinks] = useState<PublicLink[] | null>(null);
  const [pending, setPending] = useState<Pending[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const p = await api<{ uploads: UploadView[]; links: PublicLink[] }>("/api/profile");
      setUploads(p.uploads);
      setLinks(p.links);
    } catch (e) {
      setLoadError(e instanceof ApiError ? e.message : "We couldn't load your files.");
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial data load
    void load();
  }, [load]);

  async function handleFiles(kind: UploadKind, files: FileList | File[]) {
    const rules = uploadRules[kind];
    const existing = uploads?.filter((u) => u.kind === kind).length ?? 0;
    const list = Array.from(files).slice(0, kind === "cv" ? 1 : Math.max(rules.maxFiles - existing, 0));
    if (kind === "portfolio" && files.length > list.length) {
      setPending((p) => [...p, { key: crypto.randomUUID(), kind, name: `${files.length - list.length} file(s)`, progress: 0, error: `You can upload up to ${rules.maxFiles} portfolio files.` }]);
    }
    for (const file of list) {
      const key = crypto.randomUUID();
      const fail = (error: string) => setPending((p) => [...p.filter((x) => x.key !== key), { key, kind, name: file.name, progress: 0, error }]);
      if (!extOk(kind, file.name)) {
        fail(`That file type isn't supported. Use ${rules.hint.split(",")[0]}.`);
        continue;
      }
      if (file.size > rules.maxBytes) {
        fail(`That file is ${formatBytes(file.size)}. The limit is ${formatBytes(rules.maxBytes)}.`);
        continue;
      }
      setPending((p) => [...p, { key, kind, name: file.name, progress: 0 }]);
      try {
        const res = await uploadFile(kind, file, (progress) => setPending((p) => p.map((x) => (x.key === key ? { ...x, progress } : x))));
        setUploads(res.uploads);
        setPending((p) => p.filter((x) => x.key !== key));
      } catch (e) {
        fail(e instanceof Error ? e.message : "The upload failed.");
      }
    }
  }

  async function removeUpload(id: string) {
    try {
      const res = await api<{ uploads: UploadView[] }>(`/api/uploads/${id}`, { method: "DELETE" });
      setUploads(res.uploads);
    } catch (e) {
      setLoadError(e instanceof ApiError ? e.message : "We couldn't remove that file.");
    }
  }

  return (
    <section aria-labelledby="connect-title">
      <p className="label-caps text-terracotta-700">Optional</p>
      <h2 id="connect-title" className="mt-2 text-4xl sm:text-5xl">
        Connect your experience
      </h2>
      <p className="mt-4 max-w-2xl leading-relaxed text-muted">
        Give SkillBridge more information about what you can do by sharing your work, projects or professional profiles.
      </p>

      {loadError ? <p role="alert" className="mt-6 text-sm font-medium text-danger">{loadError}</p> : null}

      {isMinor(about.ageBand) ? <GuardianCard about={about} onChange={onAboutChange} /> : null}

      {!uploads || !links ? (
        <LoadingState message="Loading your files…" />
      ) : (
        <div className={cn("mt-10 space-y-6", !allowed && "pointer-events-none select-none opacity-50")} aria-disabled={!allowed} inert={!allowed}>
          <UploadCard
            kind="cv"
            title="Upload your CV"
            description="We read the text to find evidence of your skills. Uploading a new CV replaces the old one."
            uploads={uploads.filter((u) => u.kind === "cv")}
            pending={pending.filter((p) => p.kind === "cv")}
            onFiles={(f) => handleFiles("cv", f)}
            onRemove={removeUpload}
            onDismiss={(key) => setPending((p) => p.filter((x) => x.key !== key))}
          />
          <UploadCard
            kind="portfolio"
            title="Upload portfolio work"
            description="Documents or screenshots of things you've made: designs, flyers, reports, apps, products."
            uploads={uploads.filter((u) => u.kind === "portfolio")}
            pending={pending.filter((p) => p.kind === "portfolio")}
            onFiles={(f) => handleFiles("portfolio", f)}
            onRemove={removeUpload}
            onDismiss={(key) => setPending((p) => p.filter((x) => x.key !== key))}
          />
          <LinksCard links={links} onChange={setLinks} />
        </div>
      )}

      <div className="mt-10 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-end">
        <Button variant="secondary" onClick={onSkip} disabled={busy || pending.some((p) => !p.error)}>
          Skip for now
        </Button>
        <Button onClick={onContinue} loading={busy} disabled={pending.some((p) => !p.error)}>
          {busy ? "One moment…" : "Continue"}
        </Button>
      </div>
    </section>
  );
}

function UploadCard({
  kind,
  title,
  description,
  uploads,
  pending,
  onFiles,
  onRemove,
  onDismiss,
}: {
  kind: UploadKind;
  title: string;
  description: string;
  uploads: UploadView[];
  pending: Pending[];
  onFiles: (files: FileList) => void;
  onRemove: (id: string) => void;
  onDismiss: (key: string) => void;
}) {
  const rules = uploadRules[kind];
  const input = useRef<HTMLInputElement>(null);
  const [drag, setDrag] = useState(false);
  const full = kind === "portfolio" && uploads.length >= rules.maxFiles;
  const inputId = `upload-${kind}`;

  return (
    <Card className="p-5 sm:p-7">
      <div className="flex items-start gap-4">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-sand text-terracotta-700">
          {kind === "cv" ? <FileText className="size-5" strokeWidth={1.6} aria-hidden /> : <ImageIcon className="size-5" strokeWidth={1.6} aria-hidden />}
        </span>
        <div>
          <h3 className="text-lg">{title}</h3>
          <p className="mt-1 text-sm leading-relaxed text-muted">{description}</p>
        </div>
      </div>

      <ul className="mt-5 space-y-2" aria-live="polite">
        {uploads.map((u) => (
          <li key={u.id} className="flex items-center gap-3 rounded-[var(--radius-control)] border border-line bg-ivory/60 px-4 py-3 text-sm">
            {u.mimeType.startsWith("image/") ? <ImageIcon className="size-4 shrink-0 text-taupe-700" aria-hidden /> : <FileText className="size-4 shrink-0 text-taupe-700" aria-hidden />}
            <span className="min-w-0 flex-1">
              <span className="block truncate font-medium text-espresso">{u.name}</span>
              <span className="text-xs text-muted">
                {formatBytes(u.sizeBytes)} · <span className="text-sage-700">Uploaded</span>
                {!u.mimeType.startsWith("image/") && !u.hasText ? " · no readable text found" : ""}
              </span>
            </span>
            {kind === "cv" ? (
              <button type="button" className="rounded px-2 py-1 text-xs font-semibold text-terracotta-700 hover:bg-terracotta-50" onClick={() => input.current?.click()}>
                Replace
              </button>
            ) : null}
            <button
              type="button"
              aria-label={`Remove ${u.name}`}
              className="rounded p-1.5 text-muted hover:bg-danger-50 hover:text-danger"
              onClick={() => onRemove(u.id)}
            >
              <Trash2 className="size-4" aria-hidden />
            </button>
          </li>
        ))}
        {pending.map((p) => (
          <li
            key={p.key}
            className={cn(
              "flex items-center gap-3 rounded-[var(--radius-control)] border px-4 py-3 text-sm",
              p.error ? "border-danger/20 bg-danger-50" : "border-line bg-paper",
            )}
          >
            {p.error ? <X className="size-4 shrink-0 text-danger" aria-hidden /> : <Loader className="size-4 shrink-0 animate-spin text-terracotta" aria-hidden />}
            <span className="min-w-0 flex-1">
              <span className="block truncate font-medium text-espresso">{p.name}</span>
              {p.error ? (
                <span role="alert" className="text-xs text-danger">{p.error}</span>
              ) : (
                <span className="mt-1.5 block h-1 overflow-hidden rounded-full bg-beige" role="progressbar" aria-valuenow={p.progress} aria-valuemin={0} aria-valuemax={100} aria-label={`Uploading ${p.name}`}>
                  <span className="block h-full bg-terracotta transition-[width]" style={{ width: `${p.progress < 100 ? p.progress : 100}%` }} />
                </span>
              )}
            </span>
            {p.error ? (
              <button type="button" aria-label="Dismiss" className="rounded p-1.5 text-muted hover:text-espresso" onClick={() => onDismiss(p.key)}>
                <X className="size-4" aria-hidden />
              </button>
            ) : (
              <span className="text-xs text-muted">{p.progress < 100 ? `${p.progress}%` : "Reading…"}</span>
            )}
          </li>
        ))}
      </ul>

      <input
        ref={input}
        id={inputId}
        type="file"
        className="sr-only"
        accept={rules.accept}
        multiple={kind === "portfolio"}
        onChange={(e) => {
          if (e.target.files?.length) onFiles(e.target.files);
          e.target.value = "";
        }}
      />
      {(kind === "cv" && uploads.length === 0) || (kind === "portfolio" && !full) ? (
        <label
          htmlFor={inputId}
          onDragOver={(e) => {
            e.preventDefault();
            setDrag(true);
          }}
          onDragLeave={() => setDrag(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDrag(false);
            if (e.dataTransfer.files.length) onFiles(e.dataTransfer.files);
          }}
          className={cn(
            "mt-4 flex cursor-pointer flex-col items-center gap-2 rounded-[var(--radius-card)] border border-dashed px-6 py-7 text-center transition-colors",
            drag ? "border-terracotta bg-terracotta-50" : "border-line-strong bg-ivory/40 hover:border-terracotta hover:bg-terracotta-50/60",
          )}
        >
          <Upload className="size-5 text-terracotta-700" aria-hidden />
          <span className="text-sm font-semibold text-espresso">
            {kind === "cv" ? "Choose a file" : uploads.length ? "Add more files" : "Choose files"}
            <span className="hidden font-normal text-muted sm:inline"> or drag them here</span>
          </span>
          <span className="text-xs text-muted">{rules.hint}</span>
        </label>
      ) : full ? (
        <p className="mt-4 text-xs text-muted">You&rsquo;ve reached the limit of {rules.maxFiles} files. Remove one to add another.</p>
      ) : null}
    </Card>
  );
}

const socialPlaceholders: Record<string, string> = {
  linkedin: "https://www.linkedin.com/in/your-name",
  instagram: "https://www.instagram.com/your-page",
  tiktok: "https://www.tiktok.com/@your-name",
  facebook: "https://www.facebook.com/your-page",
  github: "https://github.com/your-username",
  youtube: "https://www.youtube.com/@your-channel",
};

function LinksCard({ links, onChange }: { links: PublicLink[]; onChange: (links: PublicLink[]) => void }) {
  const [type, setType] = useState<LinkType>("github");
  const [url, setUrl] = useState("");
  const [placeholder, setPlaceholder] = useState<string>(linkTypes.github.example);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const urlInput = useRef<HTMLInputElement>(null);

  async function save(next: Array<{ id: string; type: LinkType; url: string }>) {
    setSaving(true);
    setError(null);
    try {
      const res = await api<{ links: PublicLink[] }>("/api/profile/links", { method: "PUT", body: { links: next } });
      onChange(res.links);
      return true;
    } catch (e) {
      setError(e instanceof ApiError ? (e.issues[0]?.message ?? e.message) : "We couldn't save that link.");
      return false;
    } finally {
      setSaving(false);
    }
  }

  async function add(e: React.FormEvent) {
    e.preventDefault();
    const result = validatePublicLink(type, url);
    if ("error" in result) return setError(result.error);
    if (links.some((l) => l.url === result.url)) return setError("You've already added that link.");
    if (await save([...links, { id: crypto.randomUUID(), type, url: result.url }])) setUrl("");
  }

  function preferLink(platform: (typeof socialPlatforms)[number]) {
    setType(platform.linkType);
    setPlaceholder(socialPlaceholders[platform.id]);
    setError(null);
    urlInput.current?.focus();
  }

  return (
    <>
      <Card className="p-5 sm:p-7">
        <div className="flex items-start gap-4">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-sand text-terracotta-700">
            <Link2 className="size-5" strokeWidth={1.6} aria-hidden />
          </span>
          <div>
            <h3 className="text-lg">Add public links</h3>
            <p className="mt-1 text-sm leading-relaxed text-muted">
              Links to public profiles or work, like GitHub, LinkedIn, Behance or your own website. We treat these as
              things you&rsquo;ve told us about; we don&rsquo;t log in to any account.
            </p>
          </div>
        </div>

        {links.length ? (
          <ul className="mt-5 space-y-2">
            {links.map((l) => (
              <li key={l.id} className="flex items-center gap-3 rounded-[var(--radius-control)] border border-line bg-ivory/60 px-4 py-3 text-sm">
                <span className="min-w-0 flex-1">
                  <span className="block text-xs text-muted">{linkTypes[l.type].label}</span>
                  <span className="block truncate font-medium text-espresso">{l.url}</span>
                </span>
                <button
                  type="button"
                  aria-label={`Remove ${l.url}`}
                  className="rounded p-1.5 text-muted hover:bg-danger-50 hover:text-danger"
                  onClick={() => save(links.filter((x) => x.id !== l.id))}
                >
                  <Trash2 className="size-4" aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        ) : null}

        {links.length < MAX_LINKS ? (
          <form onSubmit={add} className="mt-5 grid gap-3 sm:grid-cols-[200px_1fr_auto]" noValidate>
            <label className="sr-only" htmlFor="link-type">Link type</label>
            <select
              id="link-type"
              value={type}
              onChange={(e) => {
                const t = e.target.value as LinkType;
                setType(t);
                setPlaceholder(linkTypes[t].example);
                setError(null);
              }}
              className="h-12 rounded-[var(--radius-control)] border border-line bg-paper px-3 text-sm text-espresso focus:border-terracotta focus:outline-none focus:ring-4 focus:ring-terracotta-100"
            >
              {(Object.keys(linkTypes) as LinkType[]).map((t) => (
                <option key={t} value={t}>
                  {linkTypes[t].label}
                </option>
              ))}
            </select>
            <label className="sr-only" htmlFor="link-url">Link address</label>
            <Input
              ref={urlInput}
              id="link-url"
              type="url"
              inputMode="url"
              autoComplete="url"
              value={url}
              placeholder={placeholder}
              aria-invalid={!!error}
              aria-describedby={error ? "link-error" : undefined}
              onChange={(e) => {
                setUrl(e.target.value);
                setError(null);
              }}
            />
            <Button type="submit" variant="secondary" loading={saving} className="h-12">
              Add link
            </Button>
          </form>
        ) : (
          <p className="mt-4 text-xs text-muted">You&rsquo;ve added the maximum of {MAX_LINKS} links.</p>
        )}
        {error ? (
          <p id="link-error" role="alert" className="mt-2 text-sm font-medium text-danger">
            {error}
          </p>
        ) : null}
      </Card>

      <Card className="p-5 sm:p-7">
        <div className="flex items-start gap-4">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-sand text-terracotta-700">
            <Lock className="size-5" strokeWidth={1.6} aria-hidden />
          </span>
          <div>
            <h3 className="text-lg">Connect social media accounts</h3>
            <p className="mt-1 text-sm leading-relaxed text-muted">
              Direct connections will use each platform&rsquo;s official sign-in, and we&rsquo;ll never ask for your
              password. They aren&rsquo;t available yet, so for now you can add a public profile link instead.
            </p>
          </div>
        </div>
        <ul className="mt-5 grid gap-2 sm:grid-cols-2">
          {socialPlatforms.map((p) => (
            <li key={p.id} className="flex items-center gap-3 rounded-[var(--radius-control)] border border-line bg-paper px-4 py-3">
              <span aria-hidden className="flex size-8 shrink-0 items-center justify-center rounded-full bg-beige text-sm font-semibold text-espresso-700">
                {p.label[0]}
              </span>
              <span className="flex-1">
                <span className="block text-sm font-medium text-espresso">{p.label}</span>
                <Badge tone="neutral" className="mt-0.5 px-2 py-0.5 text-[0.65rem]">
                  Coming soon
                </Badge>
              </span>
              <button
                type="button"
                className="rounded px-2 py-1.5 text-xs font-semibold text-terracotta-700 hover:bg-terracotta-50"
                onClick={() => preferLink(p)}
                aria-label={`Add a public ${p.label} link instead`}
              >
                Add link
              </button>
            </li>
          ))}
        </ul>
      </Card>
    </>
  );
}

function GuardianCard({ about, onChange }: { about: About; onChange: (about: About) => void }) {
  const [name, setName] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const consent = about.guardianConsent;

  async function save(body: unknown) {
    setSaving(true);
    setError(null);
    try {
      const res = await api<{ about: About }>("/api/profile/about", { method: "PUT", body });
      onChange(res.about);
    } catch (e) {
      setError(e instanceof ApiError ? (e.issues[0]?.message ?? e.message) : "We couldn't save that. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  if (consent) {
    return (
      <div className="mt-8 flex flex-wrap items-center gap-3 rounded-[var(--radius-control)] border border-sage/30 bg-sage-100 px-4 py-3 text-sm text-sage-700">
        <ShieldCheck className="size-4" aria-hidden />
        <span className="flex-1">
          {consent.guardianName} has agreed to you sharing files and links with SkillBridge.
        </span>
        <button type="button" className="font-semibold underline-offset-4 hover:underline" onClick={() => save({ guardianConsent: null })} disabled={saving}>
          Withdraw
        </button>
      </div>
    );
  }

  return (
    <Card className="mt-8 border-gold/40 p-5 sm:p-7">
      <div className="flex items-start gap-4">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-gold-100 text-gold-700">
          <ShieldCheck className="size-5" strokeWidth={1.6} aria-hidden />
        </span>
        <div>
          <h3 className="text-lg">Ask a parent or guardian first</h3>
          <p className="mt-1 text-sm leading-relaxed text-muted">
            Because you&rsquo;re under 18, a parent or guardian needs to agree before you share your CV, files or links
            with us. Show them this page. You can also skip this step and carry on with the answers you&rsquo;ve
            already given.
          </p>
        </div>
      </div>
      <form
        className="mt-5 space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (name.trim().length < 2) return setError("Enter your parent's or guardian's name");
          if (!agreed) return setError("Your parent or guardian needs to tick the box to agree");
          void save({ guardianConsent: { guardianName: name, confirmed: true } });
        }}
        noValidate
      >
        <Field label="Parent or guardian's full name" htmlFor="guardian-name">
          <Input id="guardian-name" value={name} maxLength={80} autoComplete="off" onChange={(e) => setName(e.target.value)} />
        </Field>
        <label className="flex items-start gap-3 text-sm leading-relaxed text-espresso">
          <input type="checkbox" className="mt-1 size-4 accent-[var(--color-terracotta-700)]" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />
          <span>
            I am this person&rsquo;s parent or guardian. I agree to them uploading files and sharing links with
            SkillBridge so it can suggest skills and careers. I understand files can be removed at any time.
          </span>
        </label>
        {error ? (
          <p role="alert" className="text-sm font-medium text-danger">
            {error}
          </p>
        ) : null}
        <Button type="submit" variant="secondary" loading={saving}>
          Save agreement
        </Button>
      </form>
    </Card>
  );
}
