"use client";

import { useCallback, useEffect, useState } from "react";
import { ClipboardList, FileImage, Hammer, Lightbulb, Trash2, Upload } from "lucide-react";
import { api, ApiError } from "@/lib/api-client";
import { formatBytes, uploadRules } from "@/lib/connect/files";
import { hasProof, levelInfo, MAX_NOTE, MAX_PROOF_FILES, type Project, type ProofEntry, type ProofStatus, type StoredProjects } from "@/lib/proof/schema";
import { cn } from "@/lib/cn";
import { Badge } from "@/components/ui/badge";
import { Button, ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ErrorState, LoadingState, Notice } from "@/components/ui/status";

type FileView = { id: string; name: string; sizeBytes: number; mimeType: string };
type ProofItem = ProofEntry & { files: FileView[] };
type ProjectsResponse = {
  result: StoredProjects | null;
  proof: Record<string, ProofItem>;
  paths?: Array<{ id: string; title: string }>;
  suggestedPathId?: string | null;
  canShare?: boolean;
  stale: boolean;
  mode: "live" | "demo";
};

const progressMessages = ["Looking at your career path…", "Choosing real, useful projects…", "Writing clear steps…", "Working out what to show employers…"];
const statusLabel: Record<ProofStatus, string> = { "not-started": "Not started", "in-progress": "In progress", done: "Done" };

function uploadProof(file: File): Promise<{ upload: FileView }> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/uploads");
    xhr.responseType = "json";
    xhr.onload = () => (xhr.status >= 200 && xhr.status < 300 ? resolve(xhr.response) : reject(new Error(xhr.response?.error?.message ?? "The upload failed. Please try again.")));
    xhr.onerror = () => reject(new Error("We couldn't reach SkillBridge. Check your connection and try again."));
    const form = new FormData();
    form.append("kind", "proof");
    form.append("file", file);
    xhr.send(form);
  });
}

export function ProjectsView() {
  const [data, setData] = useState<ProjectsResponse | null>(null);
  const [meta, setMeta] = useState<Pick<ProjectsResponse, "paths" | "suggestedPathId" | "canShare">>({});
  const [loadError, setLoadError] = useState<string | null>(null);
  const [running, setRunning] = useState(false);
  const [runError, setRunError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);
  const [pathId, setPathId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoadError(null);
    try {
      const res = await api<ProjectsResponse>("/api/analysis/projects");
      setData(res);
      setMeta({ paths: res.paths, suggestedPathId: res.suggestedPathId, canShare: res.canShare });
      setPathId(res.result?.pathId ?? res.suggestedPathId ?? null);
    } catch (e) {
      setLoadError(e instanceof ApiError ? e.message : "We couldn't load your projects.");
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial data load
    void load();
  }, [load]);

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setTick((t) => t + 1), 4000);
    return () => clearInterval(id);
  }, [running]);

  async function run(force: boolean) {
    setRunning(true);
    setRunError(null);
    setTick(0);
    try {
      setData(await api<ProjectsResponse>("/api/analysis/projects", { method: "POST", body: { pathId: pathId ?? undefined, force } }));
    } catch (e) {
      setRunError(e instanceof ApiError ? e.message : "Something went wrong. Please try again.");
    } finally {
      setRunning(false);
    }
  }

  const setProof = (proof: Record<string, ProofItem>) => setData((d) => (d ? { ...d, proof } : d));

  if (loadError) return <ErrorState message={loadError} action={<Button onClick={load}>Try again</Button>} />;
  if (!data) return <LoadingState message="Loading…" />;
  const paths = meta.paths ?? [];

  if (!paths.length && !data.result) {
    return (
      <Notice className="max-w-xl">
        <p>First see your career paths. Projects are built for one of them.</p>
        <ButtonLink href="/careers" className="mt-4">
          See my career paths
        </ButtonLink>
      </Notice>
    );
  }

  const demoBanner =
    data.mode === "demo" ? (
      <Notice tone="gold" className="mb-8">
        <strong className="font-semibold">Demo projects.</strong> The AI isn&rsquo;t connected yet, so these come from
        simple rules. Once the AI key is added, you&rsquo;ll get projects shaped around your own story.
      </Notice>
    ) : null;

  if (running) {
    return (
      <div className="max-w-xl">
        {demoBanner}
        <Card className="p-8 text-center">
          <div className="mx-auto size-10 animate-spin rounded-full border-2 border-beige border-t-terracotta" aria-hidden />
          <p role="status" aria-live="polite" className="mt-6 font-display text-3xl">
            {progressMessages[tick % progressMessages.length]}
          </p>
          <p className="mt-3 text-sm text-muted">This can take up to a minute.</p>
        </Card>
      </div>
    );
  }

  const errorPanel = runError ? (
    <div className="mb-8">
      <ErrorState title="That didn't finish" message={runError} action={<Button onClick={() => run(true)}>Try again</Button>} />
    </div>
  ) : null;

  const pathPicker =
    paths.length > 1 ? (
      <label className="flex flex-wrap items-center gap-3 text-sm text-espresso-700">
        Projects for
        <select
          value={pathId ?? ""}
          onChange={(e) => setPathId(e.target.value)}
          className="rounded-[var(--radius-control)] border border-line-strong bg-paper px-3 py-2 text-espresso"
        >
          {paths.map((p) => (
            <option key={p.id} value={p.id}>
              {p.title}
            </option>
          ))}
        </select>
      </label>
    ) : null;

  if (!data.result) {
    return (
      <div className="max-w-xl">
        {demoBanner}
        {errorPanel}
        <div className="arch flex flex-col items-center bg-beige px-8 pb-10 pt-24 text-center">
          <p className="label-caps text-muted">Ready when you are</p>
          <p className="mt-4 font-display text-4xl leading-tight">Let&rsquo;s plan work you can show.</p>
          <p className="mt-4 text-sm leading-relaxed text-espresso-700">
            We&rsquo;ll suggest two or three practical projects with clear steps, what to hand in, and how to show them
            to employers.
          </p>
          {pathPicker ? <div className="mt-6">{pathPicker}</div> : null}
          <Button size="lg" className="mt-8" onClick={() => run(false)}>
            Show my projects
          </Button>
        </div>
      </div>
    );
  }

  const { projects, pathTitle, removedClaims, createdAt } = data.result;
  const doneCount = projects.projects.filter((p) => data.proof[p.id]?.status === "done").length;

  return (
    <div>
      {demoBanner}
      {errorPanel}
      {data.stale ? (
        <Notice className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <span>Your career paths have changed since these projects were made.</span>
          <Button variant="secondary" onClick={() => run(false)}>
            Update
          </Button>
        </Notice>
      ) : null}

      <div className="rounded-[var(--radius-card)] bg-espresso p-8 text-ivory sm:p-10">
        <p className="label-caps text-terracotta">Projects for</p>
        <h2 className="mt-3 font-display text-4xl text-ivory sm:text-5xl">{pathTitle}</h2>
        <p className="mt-4 max-w-3xl text-lg leading-relaxed text-beige">{projects.intro}</p>
        <p data-testid="projects-done" className="mt-6 text-sm font-semibold text-ivory">
          {doneCount} of {projects.projects.length} projects done
        </p>
      </div>

      <ol className="mt-10 space-y-8">
        {projects.projects.map((p, i) => (
          <li key={p.id} data-project={p.id}>
            <ProjectCard
              project={p}
              index={i}
              proof={data.proof[p.id]}
              canShare={meta.canShare !== false}
              onProof={setProof}
            />
          </li>
        ))}
      </ol>

      <div className="mt-10 flex flex-col gap-4 border-t border-line pt-8 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-muted">
          Made {new Date(createdAt).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}.
          {removedClaims > 0 ? ` We left out ${removedClaims} suggestion${removedClaims === 1 ? "" : "s"} that weren't tied to your skills or didn't fit.` : ""}
        </p>
        <div className="flex flex-wrap items-center gap-3">
          {pathPicker}
          <Button variant="secondary" onClick={() => run(pathId === data.result?.pathId)}>
            {pathId === data.result.pathId ? "Suggest new projects" : "Show projects for this path"}
          </Button>
        </div>
      </div>
      <p className="mt-6 text-xs leading-relaxed text-muted">
        Proof you add is self-reported: SkillBridge stores it for you but doesn&rsquo;t check it, so it&rsquo;s never
        marked as verified. Suggesting new projects starts a fresh list; your files stay in your account.
      </p>
      <div className="mt-8 flex flex-col items-start gap-4 rounded-[var(--radius-card)] bg-terracotta-deep p-8 text-ivory sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="font-display text-3xl">Put your proof to work.</p>
          <p className="mt-1 text-sm text-beige">Jobs, internships, training, mentors and communities matched to you.</p>
        </div>
        <ButtonLink href="/opportunities" variant="inverse">
          See opportunities
        </ButtonLink>
      </div>
    </div>
  );
}

function ProjectCard({
  project: p,
  index,
  proof,
  canShare,
  onProof,
}: {
  project: Project;
  index: number;
  proof: ProofItem | undefined;
  canShare: boolean;
  onProof: (proof: Record<string, ProofItem>) => void;
}) {
  const entry: ProofItem = proof ?? { status: "not-started", note: "", link: null, uploadIds: [], updatedAt: null, files: [] };
  const [note, setNote] = useState(entry.note);
  const [link, setLink] = useState(entry.link ?? "");
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);

  async function save(update: Record<string, unknown>, what: string) {
    setBusy(what);
    setError(null);
    setSaved(null);
    try {
      const res = await api<{ proof: Record<string, ProofItem> }>("/api/projects/proof", { method: "PUT", body: { projectId: p.id, ...update } });
      onProof(res.proof);
      setSaved(what);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "That didn't save. Please try again.");
    } finally {
      setBusy(null);
    }
  }

  async function addFiles(files: FileList | null) {
    if (!files?.length) return;
    const room = MAX_PROOF_FILES - entry.uploadIds.length;
    const list = Array.from(files).slice(0, Math.max(room, 0));
    if (!list.length) return setError(`You can add up to ${MAX_PROOF_FILES} files to a project. Remove one first.`);
    setBusy("files");
    setError(null);
    setSaved(null);
    const ids = [...entry.uploadIds];
    try {
      for (const file of list) {
        if (file.size > uploadRules.proof.maxBytes) throw new Error(`"${file.name}" is ${formatBytes(file.size)}. The limit is 4 MB.`);
        const { upload } = await uploadProof(file);
        ids.push(upload.id);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "The upload failed.");
    }
    if (ids.length !== entry.uploadIds.length) await save({ uploadIds: ids }, "files");
    else setBusy(null);
  }

  async function removeFile(id: string) {
    await save({ uploadIds: entry.uploadIds.filter((u) => u !== id) }, "files");
    await api(`/api/uploads/${id}`, { method: "DELETE" }).catch(() => undefined);
  }

  const ready = hasProof({ note, link: link.trim() || null, uploadIds: entry.uploadIds });

  return (
    <Card className="p-6 sm:p-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="label-caps text-terracotta-700">
            Project {index + 1} · about {p.hours} hour{p.hours === 1 ? "" : "s"}
          </p>
          <h3 className="mt-2 font-display text-4xl">{p.title}</h3>
        </div>
        <div className="flex flex-wrap gap-2">
          <Badge tone={p.level === "starter" ? "sage" : "gold"} title={levelInfo[p.level].detail}>
            Difficulty: {levelInfo[p.level].label}
          </Badge>
          <Badge tone={entry.status === "done" ? "sage" : "neutral"} data-status={entry.status}>
            {statusLabel[entry.status]}
          </Badge>
        </div>
      </div>
      <p className="mt-4 max-w-3xl leading-relaxed text-espresso-700">{p.summary}</p>
      {p.tools.length ? (
        <p className="mt-3 text-sm text-espresso-700">
          <span className="font-semibold text-espresso">Tools: </span>
          {p.tools.join(", ")}
        </p>
      ) : null}
      <div className="mt-4 flex flex-wrap gap-2">
        {p.skills.map((s) => (
          <Badge key={s.skill} tone={s.skillKind === "gap" ? "terracotta" : "sage"}>
            {s.skillKind === "gap" ? "Building" : "Using"}: {s.skill}
          </Badge>
        ))}
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1.4fr_1fr]">
        <section aria-label="Steps">
          <h4 className="flex items-center gap-2 text-sm font-semibold text-espresso">
            <Hammer className="size-4 text-terracotta-700" aria-hidden /> Steps
          </h4>
          <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm leading-relaxed text-espresso-700 marker:text-terracotta-700">
            {p.steps.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ol>
        </section>
        <div className="space-y-6">
          <section aria-label="What you'll hand in">
            <h4 className="flex items-center gap-2 text-sm font-semibold text-espresso">
              <ClipboardList className="size-4 text-terracotta-700" aria-hidden /> What you&rsquo;ll finish
            </h4>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-espresso-700">
              {p.deliverables.map((d) => (
                <li key={d}>{d}</li>
              ))}
            </ul>
          </section>
          <section aria-label="Proof to capture">
            <h4 className="flex items-center gap-2 text-sm font-semibold text-espresso">
              <FileImage className="size-4 text-terracotta-700" aria-hidden /> Proof to capture
            </h4>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-espresso-700">
              {p.evidence.map((d) => (
                <li key={d}>{d}</li>
              ))}
            </ul>
          </section>
          <section aria-label="Showing employers" className="rounded-[var(--radius-control)] bg-ivory p-4">
            <h4 className="flex items-center gap-2 text-sm font-semibold text-espresso">
              <Lightbulb className="size-4 text-gold" aria-hidden /> Showing employers
            </h4>
            <p className="mt-1 text-sm leading-relaxed text-espresso-700">{p.showEmployers}</p>
          </section>
        </div>
      </div>

      <section aria-label="Your proof" className="mt-8 border-t border-line pt-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h4 className="font-display text-3xl">Your proof</h4>
          <p className="text-xs text-muted">Self-reported. SkillBridge stores it but doesn&rsquo;t check it.</p>
        </div>

        <label className="mt-4 block text-sm font-semibold text-espresso" htmlFor={`note-${p.id}`}>
          What did you do, and what changed?
        </label>
        <textarea
          id={`note-${p.id}`}
          value={note}
          maxLength={MAX_NOTE}
          rows={4}
          onChange={(e) => setNote(e.target.value)}
          placeholder="For example: I made a price list for my aunt's shop. Customers now ask fewer questions and she updates it every Monday."
          className="mt-2 w-full rounded-[var(--radius-control)] border border-line-strong bg-paper p-3 text-sm text-espresso placeholder:text-muted focus:border-terracotta focus:outline-none"
        />
        <div className="mt-1 flex justify-between text-xs text-muted">
          <span>{note.length}/{MAX_NOTE}</span>
        </div>

        {canShare ? (
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <div>
              <label className="block text-sm font-semibold text-espresso" htmlFor={`link-${p.id}`}>
                Public link (optional)
              </label>
              <input
                id={`link-${p.id}`}
                type="url"
                inputMode="url"
                value={link}
                onChange={(e) => setLink(e.target.value)}
                placeholder="https://…"
                className="mt-2 w-full rounded-[var(--radius-control)] border border-line-strong bg-paper p-3 text-sm text-espresso focus:border-terracotta focus:outline-none"
              />
              <p className="mt-1 text-xs text-muted">A post, a shared folder or a page showing the work. Only add public links.</p>
            </div>
            <div>
              <p className="text-sm font-semibold text-espresso">Photos or files (optional)</p>
              <label
                className={cn(
                  "mt-2 flex cursor-pointer items-center justify-center gap-2 rounded-[var(--radius-control)] border border-dashed border-taupe bg-paper p-3 text-sm text-espresso-700 hover:border-terracotta",
                  (busy === "files" || entry.uploadIds.length >= MAX_PROOF_FILES) && "pointer-events-none opacity-50",
                )}
              >
                <Upload className="size-4" aria-hidden />
                {busy === "files" ? "Uploading…" : "Add photos or a PDF"}
                <input
                  type="file"
                  multiple
                  accept={uploadRules.proof.accept}
                  className="sr-only"
                  onChange={(e) => {
                    void addFiles(e.target.files);
                    e.target.value = "";
                  }}
                />
              </label>
              <p className="mt-1 text-xs text-muted">{uploadRules.proof.hint}, up to {MAX_PROOF_FILES} per project.</p>
              {entry.files.length ? (
                <ul className="mt-3 space-y-2">
                  {entry.files.map((f) => (
                    <li key={f.id} className="flex items-center justify-between gap-2 rounded-[var(--radius-control)] border border-line bg-paper px-3 py-2 text-sm">
                      <a href={`/api/uploads/${f.id}`} target="_blank" rel="noreferrer" className="min-w-0 truncate text-espresso underline-offset-4 hover:underline">
                        {f.name}
                      </a>
                      <span className="flex shrink-0 items-center gap-2 text-xs text-muted">
                        {formatBytes(f.sizeBytes)}
                        <button type="button" onClick={() => removeFile(f.id)} aria-label={`Remove ${f.name}`} className="rounded p-1 hover:bg-beige/60">
                          <Trash2 className="size-4" aria-hidden />
                        </button>
                      </span>
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          </div>
        ) : (
          <Notice className="mt-4">
            To add links or files, ask a parent or guardian to agree first, in the{" "}
            <a href="/experience" className="font-semibold underline underline-offset-4">
              Connect step
            </a>
            . You can still write about what you did.
          </Notice>
        )}

        {error ? <p role="alert" className="mt-4 text-sm text-danger">{error}</p> : null}
        {saved && !error ? (
          <p role="status" className="mt-4 text-sm text-sage-700">
            Saved.
          </p>
        ) : null}

        <div className="mt-6 flex flex-wrap gap-3">
          <Button
            variant="secondary"
            disabled={!!busy}
            onClick={() => save({ note, ...(canShare ? { link: link.trim() || null } : {}) }, "proof")}
          >
            {busy === "proof" ? "Saving…" : "Save my proof"}
          </Button>
          {entry.status === "done" ? (
            <Button variant="ghost" disabled={!!busy} onClick={() => save({ status: "in-progress" }, "status")}>
              Mark as not done
            </Button>
          ) : (
            <Button
              disabled={!!busy || !ready}
              title={ready ? undefined : "Add a short write-up, a link or a photo first"}
              onClick={() => save({ status: "done", note, ...(canShare ? { link: link.trim() || null } : {}) }, "status")}
            >
              Mark project as done
            </Button>
          )}
        </div>
        {!ready && entry.status !== "done" ? (
          <p className="mt-2 text-xs text-muted">To mark it done, add a short write-up (a few sentences), a link or a photo.</p>
        ) : null}
      </section>
    </Card>
  );
}
