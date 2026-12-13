"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Check, Clock, Sparkles, Trash2, Upload } from "lucide-react";
import { api, ApiError } from "@/lib/api-client";
import { formatBytes, uploadRules } from "@/lib/connect/files";
import { demonstrates, proofStats, trustedPathId } from "@/lib/proof/present";
import { hasProof, levelInfo, MAX_NOTE, MAX_PROOF_FILES, type Project, type ProofEntry, type ProofStatus, type StoredProjects } from "@/lib/proof/schema";
import { cn } from "@/lib/cn";
import { Badge } from "@/components/ui/badge";
import { Button, ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ErrorState, LoadingState, Notice } from "@/components/ui/status";
import { WithdrawnNotice, type Withdrawal } from "@/components/ui/withdrawn-notice";

type FileView = { id: string; name: string; sizeBytes: number; mimeType: string };
type ProofItem = ProofEntry & { files: FileView[] };
type ProjectsResponse = {
  result: StoredProjects | null;
  proof: Record<string, ProofItem>;
  paths?: Array<{ id: string; title: string }>;
  suggestedPathId?: string | null;
  canShare?: boolean;
  stale: boolean;
  /** Set when this was built on an account that was later disconnected. */
  withdrawn?: Withdrawal;
  mode: "live" | "demo";
};

const progressMessages = ["Looking at your career path…", "Choosing real, useful projects…", "Writing clear steps…", "Working out what to show employers…"];
const statusLabel: Record<ProofStatus, string> = { "not-started": "Not started", "in-progress": "In progress", done: "Done" };
const emptyEntry: ProofItem = { status: "not-started", note: "", link: null, uploadIds: [], stepsDone: [], updatedAt: null, files: [] };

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
  /** A path chosen elsewhere (the roadmap) that differs from the current projects. Never replaces them on its own. */
  const [offerPath, setOfferPath] = useState<string | null>(null);
  const started = useRef(false);

  const run = useCallback(async (force: boolean, forPath: string | null) => {
    setRunning(true);
    setRunError(null);
    setTick(0);
    try {
      setData(await api<ProjectsResponse>("/api/analysis/projects", { method: "POST", body: { pathId: forPath ?? undefined, force } }));
      setOfferPath(null);
    } catch (e) {
      setRunError(e instanceof ApiError ? e.message : "Something went wrong. Please try again.");
    } finally {
      setRunning(false);
    }
  }, []);

  const load = useCallback(async () => {
    setLoadError(null);
    try {
      const res = await api<ProjectsResponse>("/api/analysis/projects");
      setData(res);
      setMeta({ paths: res.paths, suggestedPathId: res.suggestedPathId, canShare: res.canShare });
      // The URL's path is only a hint: it counts only if it is one of this person's own paths.
      const asked = trustedPathId(new URLSearchParams(window.location.search).get("path"), res.paths ?? []);
      const chosen = asked ?? res.result?.pathId ?? res.suggestedPathId ?? null;
      setPathId(chosen);
      if (!started.current) {
        started.current = true;
        if (window.location.search) window.history.replaceState(null, "", window.location.pathname);
        if (!res.result && chosen) void run(false, chosen);
        else if (res.result && asked && asked !== res.result.pathId) setOfferPath(asked);
      }
    } catch (e) {
      setLoadError(e instanceof ApiError ? e.message : "We couldn't load your projects.");
    }
  }, [run]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial data load
    void load();
  }, [load]);

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setTick((t) => t + 1), 4000);
    return () => clearInterval(id);
  }, [running]);

  const setProof = (proof: Record<string, ProofItem>) => setData((d) => (d ? { ...d, proof } : d));

  if (loadError) return <ErrorState message={loadError} action={<Button onClick={load}>Try again</Button>} />;
  if (!data) return <LoadingState message="Loading…" />;
  const paths = meta.paths ?? [];
  const titleOf = (id: string | null) => paths.find((p) => p.id === id)?.title ?? "this path";

  if (!paths.length && !data.result) {
    return (
      <Notice className="max-w-xl">
        <p>First choose a career. Projects are built for it.</p>
        <ButtonLink href="/careers" className="mt-4">
          See my career paths
        </ButtonLink>
      </Notice>
    );
  }

  const demoBanner =
    data.mode === "demo" ? (
      <Notice tone="gold" className="mb-6">
        <strong className="font-semibold">Demo projects.</strong> These come from simple rules until the AI is connected.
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
    <div className="mb-6">
      <ErrorState title="That didn't finish" message={runError} action={<Button onClick={() => run(false, pathId)}>Try again</Button>} />
    </div>
  ) : null;

  const pathPicker =
    paths.length > 1 ? (
      <label className="flex min-w-0 flex-wrap items-center gap-3 text-sm text-espresso-700">
        Projects for
        <select
          value={pathId ?? ""}
          onChange={(e) => setPathId(e.target.value)}
          className="min-w-0 max-w-full rounded-[var(--radius-control)] border border-line-strong bg-paper px-3 py-2 text-espresso"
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
        <Card className="p-6 text-center sm:p-8">
          <p className="font-display text-3xl leading-tight">Let&rsquo;s plan work you can show.</p>
          <p className="mt-3 text-sm leading-relaxed text-espresso-700">Two or three practical projects with clear steps.</p>
          {pathPicker ? <div className="mt-5 flex justify-center">{pathPicker}</div> : null}
          <Button size="lg" className="mt-6" onClick={() => run(false, pathId)}>
            Show my projects
          </Button>
        </Card>
      </div>
    );
  }

  const { projects, pathTitle, removedClaims, createdAt } = data.result;
  const stats = proofStats(projects.projects, data.proof);
  const samePath = pathId === data.result.pathId;

  return (
    <div className="max-w-4xl">
      {demoBanner}
      {errorPanel}
      {offerPath ? (
        <Notice className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <span>
            You chose <strong className="font-semibold">{titleOf(offerPath)}</strong>. Make projects for it? Finished projects stay on your profile.
          </span>
          <span className="flex flex-wrap gap-2">
            <Button variant="secondary" onClick={() => run(false, offerPath)}>
              Make projects
            </Button>
            <Button variant="ghost" onClick={() => { setOfferPath(null); setPathId(data.result?.pathId ?? null); }}>
              Keep these
            </Button>
          </span>
        </Notice>
      ) : null}
      <WithdrawnNotice withdrawn={data.withdrawn} what="project list" kind="outdated" className="mb-4" />
      {data.stale ? (
        <Notice className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <span>Your career paths have changed since these projects were made.</span>
          <Button variant="secondary" onClick={() => run(false, data.result?.pathId ?? null)}>
            Update
          </Button>
        </Notice>
      ) : null}

      <div className="rounded-[var(--radius-card)] bg-espresso p-6 text-ivory sm:p-8">
        <p className="label-caps text-terracotta">Projects for</p>
        <h2 className="mt-2 font-display text-3xl text-ivory sm:text-4xl">{pathTitle}</h2>
        <div className="mt-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
            <span data-testid="projects-done" className="font-semibold text-ivory">
              {stats.done} of {stats.total} projects done · {stats.percent}%
            </span>
            {stats.started ? <span className="text-beige">{stats.started} in progress</span> : null}
          </div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-espresso-700" role="progressbar" aria-label="Projects done" aria-valuemin={0} aria-valuemax={100} aria-valuenow={stats.percent}>
            <div className="h-full rounded-full bg-sage transition-all" style={{ width: `${stats.percent}%` }} />
          </div>
        </div>
      </div>

      <ol className="mt-6 space-y-5">
        {projects.projects.map((p, i) => (
          <li key={p.id} data-project={p.id}>
            <ProjectCard project={p} index={i} proof={data.proof[p.id]} canShare={meta.canShare !== false} onProof={setProof} />
          </li>
        ))}
      </ol>

      <div className="mt-8 flex flex-col gap-4 border-t border-line pt-6 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-muted">
          Made {new Date(createdAt).toLocaleDateString(undefined, { dateStyle: "medium" })}.
          {removedClaims > 0 ? ` We left out ${removedClaims} suggestion${removedClaims === 1 ? "" : "s"} that didn't fit.` : ""}
        </p>
        <div className="flex min-w-0 flex-wrap items-center gap-3">
          {pathPicker}
          <Button variant="secondary" className="h-auto min-h-10 whitespace-normal py-2" onClick={() => run(samePath, pathId)}>
            {samePath ? "Suggest new projects" : "Show projects for this path"}
          </Button>
        </div>
      </div>
      <p className="mt-4 text-xs leading-relaxed text-muted">
        Your proof is self-reported. SkillBridge keeps it for you but doesn&rsquo;t check it, so it&rsquo;s never marked as verified.
        New projects start a fresh list; finished projects stay on{" "}
        <a href="/profile" className="underline underline-offset-4">My Profile</a>.
      </p>
      <div className="mt-8 flex flex-col items-start gap-4 rounded-[var(--radius-card)] bg-terracotta-deep p-6 text-ivory sm:flex-row sm:items-center sm:justify-between sm:p-8">
        <div>
          <p className="font-display text-2xl sm:text-3xl">Put your proof to work.</p>
          <p className="mt-1 text-sm text-beige">Jobs, training, mentors and communities matched to you.</p>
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
  const entry: ProofItem = proof ?? emptyEntry;
  const [note, setNote] = useState(entry.note);
  const [link, setLink] = useState(entry.link ?? "");
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [details, setDetails] = useState(false);
  const [editing, setEditing] = useState(false);
  const [steps, setSteps] = useState<number[]>(entry.stepsDone);

  async function save(update: Record<string, unknown>, what: string) {
    setBusy(what);
    setError(null);
    setSaved(false);
    try {
      const res = await api<{ proof: Record<string, ProofItem> }>("/api/projects/proof", { method: "PUT", body: { projectId: p.id, ...update } });
      onProof(res.proof);
      setSteps(res.proof[p.id]?.stepsDone ?? []);
      setSaved(true);
      return true;
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "That didn't save. Please try again.");
      setSteps(entry.stepsDone);
      return false;
    } finally {
      setBusy(null);
    }
  }

  function toggleStep(i: number) {
    const next = steps.includes(i) ? steps.filter((s) => s !== i) : [...steps, i].sort((a, b) => a - b);
    setSteps(next);
    void save({ stepsDone: next }, "steps");
  }

  async function addFiles(files: FileList | null) {
    if (!files?.length) return;
    const room = MAX_PROOF_FILES - entry.uploadIds.length;
    const list = Array.from(files).slice(0, Math.max(room, 0));
    if (!list.length) return setError(`You can add up to ${MAX_PROOF_FILES} files to a project. Remove one first.`);
    setBusy("files");
    setError(null);
    setSaved(false);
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
    if (await save({ uploadIds: entry.uploadIds.filter((u) => u !== id) }, "files")) {
      await api(`/api/uploads/${id}`, { method: "DELETE" }).catch(() => undefined);
    }
  }

  const linkValue = canShare ? { link: link.trim() || null } : {};
  const ready = hasProof({ note, link: link.trim() || null, uploadIds: entry.uploadIds });
  const isStarted = entry.status !== "not-started";
  const isDone = entry.status === "done";
  const showForm = isStarted && (!isDone || editing);

  return (
    <Card className="p-5 sm:p-7" data-status={entry.status}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="label-caps text-terracotta-700">
            Project {index + 1} · {levelInfo[p.level].label}
          </p>
          <h3 className="mt-1 font-display text-2xl leading-tight sm:text-3xl">{p.title}</h3>
        </div>
        <Badge tone={isDone ? "sage" : entry.status === "in-progress" ? "gold" : "neutral"} data-status={entry.status}>
          {isDone ? <Check className="mr-1 inline size-3" aria-hidden /> : null}
          {statusLabel[entry.status]}
        </Badge>
      </div>
      <p className="mt-3 leading-relaxed text-espresso-700">{p.summary}</p>
      <p data-testid="demonstrates" className="mt-3 flex items-start gap-2 text-sm text-espresso">
        <Sparkles className="mt-0.5 size-4 shrink-0 text-terracotta-700" aria-hidden />
        <span>{demonstrates(p)}</span>
      </p>
      <p className="mt-2 flex items-center gap-1 text-xs text-muted">
        <Clock className="size-3.5" aria-hidden /> About {p.hours} hour{p.hours === 1 ? "" : "s"}
      </p>

      <div className="mt-5 rounded-[var(--radius-control)] bg-ivory p-4">
        <p className="text-sm font-semibold text-espresso">What you&rsquo;ll finish</p>
        <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-espresso-700">
          {p.deliverables.map((d) => (
            <li key={d}>{d}</li>
          ))}
        </ul>
      </div>

      {isStarted ? (
        <section aria-label="Steps" className="mt-5">
          <p className="text-sm font-semibold text-espresso">
            Steps <span className="font-normal text-muted">· {steps.length} of {p.steps.length} done</span>
          </p>
          <ol className="mt-2 divide-y divide-line rounded-[var(--radius-control)] border border-line">
            {p.steps.map((s, i) => {
              const on = steps.includes(i);
              return (
                <li key={s}>
                  <label className="flex cursor-pointer items-start gap-3 p-3 text-sm leading-relaxed">
                    <input
                      type="checkbox"
                      data-step={i}
                      checked={on}
                      onChange={() => toggleStep(i)}
                      className="mt-0.5 size-5 shrink-0 accent-[var(--color-espresso)]"
                    />
                    <span className={cn("min-w-0", on ? "text-muted line-through" : "text-espresso-700")}>
                      <span className="font-semibold text-espresso">{i + 1}.</span> {s}
                    </span>
                  </label>
                </li>
              );
            })}
          </ol>
        </section>
      ) : (
        <div className="mt-5 flex flex-wrap gap-3">
          <Button onClick={() => save({ status: "in-progress" }, "start")} disabled={!!busy}>
            {busy === "start" ? "Starting…" : "Start project"}
          </Button>
        </div>
      )}

      <button type="button" onClick={() => setDetails((d) => !d)} aria-expanded={details} className="mt-4 text-sm font-semibold text-terracotta-700 underline-offset-4 hover:underline">
        {details ? "Hide details" : isStarted ? "Show details" : "Show steps and details"}
      </button>
      {details ? (
        <div className="mt-3 space-y-4 text-sm text-espresso-700">
          {!isStarted ? (
            <div>
              <p className="font-semibold text-espresso">Steps</p>
              <ol className="mt-1 list-decimal space-y-1 pl-5 marker:text-terracotta-700">
                {p.steps.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ol>
            </div>
          ) : null}
          <div>
            <p className="font-semibold text-espresso">Proof to capture</p>
            <ul className="mt-1 list-disc space-y-1 pl-5">
              {p.evidence.map((d) => (
                <li key={d}>{d}</li>
              ))}
            </ul>
          </div>
          <div>
            <p className="font-semibold text-espresso">Showing employers</p>
            <p className="mt-1 leading-relaxed">{p.showEmployers}</p>
          </div>
          {p.tools.length ? (
            <p>
              <span className="font-semibold text-espresso">Tools: </span>
              {p.tools.join(", ")}
            </p>
          ) : null}
          <div className="flex flex-wrap gap-2">
            {p.skills.map((s) => (
              <Badge key={s.skill} tone={s.skillKind === "gap" ? "terracotta" : "sage"}>
                {s.skillKind === "gap" ? "Building" : "Using"}: {s.skill}
              </Badge>
            ))}
          </div>
        </div>
      ) : null}

      {isDone && !editing ? (
        <section aria-label="Your proof" className="mt-6 border-t border-line pt-5">
          <p className="text-sm font-semibold text-espresso">Your proof <span className="font-normal text-muted">· self-reported</span></p>
          {entry.note ? <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-espresso-700">{entry.note}</p> : null}
          {entry.link ? (
            <a href={entry.link} target="_blank" rel="noreferrer nofollow" className="mt-2 block break-all text-sm text-terracotta-700 underline underline-offset-4">
              {entry.link}
            </a>
          ) : null}
          {entry.files.length ? <p className="mt-2 text-xs text-muted">{entry.files.length} file{entry.files.length === 1 ? "" : "s"} added</p> : null}
          <div className="mt-4 flex flex-wrap gap-3">
            <Button variant="secondary" onClick={() => setEditing(true)}>Edit proof</Button>
            <Button variant="ghost" disabled={!!busy} onClick={() => save({ status: "in-progress" }, "status")}>Mark as not done</Button>
          </div>
        </section>
      ) : null}

      {showForm ? (
        <section aria-label="Your proof" className="mt-6 border-t border-line pt-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h4 className="font-display text-2xl">Add your proof</h4>
            <p className="text-xs text-muted">Self-reported. Never marked as verified.</p>
          </div>

          <label className="mt-3 block text-sm font-semibold text-espresso" htmlFor={`note-${p.id}`}>
            What did you do, and what changed?
          </label>
          <textarea
            id={`note-${p.id}`}
            value={note}
            maxLength={MAX_NOTE}
            rows={4}
            onChange={(e) => setNote(e.target.value)}
            placeholder="For example: I made a price list for my aunt's shop. Customers now ask fewer questions."
            className="mt-2 w-full rounded-[var(--radius-control)] border border-line-strong bg-paper p-3 text-sm text-espresso placeholder:text-muted focus:border-terracotta focus:outline-none"
          />
          <p className="mt-1 text-right text-xs text-muted">{note.length}/{MAX_NOTE}</p>

          {canShare ? (
            <div className="mt-3 grid gap-4 md:grid-cols-2">
              <div className="min-w-0">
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
                <p className="mt-1 text-xs text-muted">A post, shared folder or page showing the work.</p>
              </div>
              <div className="min-w-0">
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
                <p className="mt-1 text-xs text-muted">{uploadRules.proof.hint}, up to {MAX_PROOF_FILES}.</p>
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

          <div className="mt-5 flex flex-wrap gap-3">
            <Button variant="secondary" disabled={!!busy} onClick={() => save({ note, ...linkValue }, "proof")}>
              {busy === "proof" ? "Saving…" : "Save proof"}
            </Button>
            <Button
              disabled={!!busy || !ready}
              title={ready ? undefined : "Add a short write-up, a link or a photo first"}
              onClick={async () => {
                if (await save({ status: "done", note, ...linkValue }, "status")) setEditing(false);
              }}
            >
              {isDone ? "Save and keep done" : "Mark project as done"}
            </Button>
          </div>
          {!ready ? <p className="mt-2 text-xs text-muted">To finish, add a few sentences about what you did, a link or a photo.</p> : null}
        </section>
      ) : null}

      {error ? <p role="alert" className="mt-4 text-sm text-danger">{error}</p> : null}
      <p role="status" aria-live="polite" className="mt-2 min-h-4 text-xs text-sage-700">
        {busy === "steps" ? "Saving…" : saved && !error ? "Saved" : ""}
      </p>
    </Card>
  );
}
