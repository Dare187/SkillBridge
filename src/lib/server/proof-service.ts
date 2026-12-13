import "server-only";
import { personTexts } from "./skills-service";
import { randomUUID } from "node:crypto";
import { and, count, desc, eq, gte } from "drizzle-orm";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { getDb, schema } from "@/lib/db";
import type { ProfileRow } from "@/lib/db/schema";
import { canShareEvidence } from "@/lib/about/schema";
import { AI_MODEL, AiError, aiMode, anthropic, toAiError } from "@/lib/ai/client";
import { validatePublicLink } from "@/lib/connect/links";
import { buildDemoProjects } from "@/lib/proof/demo";
import { buildProjectsUserMessage, PROJECTS_SYSTEM_PROMPT } from "@/lib/proof/prompt";
import {
  hasProof,
  isCompleted,
  modelProjectsSchema,
  proofEntrySchema,
  projectProofSchema,
  type ArchivedProof,
  type ModelProjects,
  type ProjectProof,
  type ProjectsInput,
  type ProofEntry,
  type ProofUpdate,
  type StoredProjects,
} from "@/lib/proof/schema";
import { validateProjects, type ValidatedProjects } from "@/lib/proof/validate";
import { latestCareers } from "./careers-service";
import { profileAbout } from "./profile-view";
import { latestRoadmap } from "./roadmap-service";
import { listUploads, type UploadView } from "./uploads";

const KIND = "projects";
const DAILY_LIMIT = Number(process.env.SKILLBRIDGE_DAILY_ANALYSIS_LIMIT ?? 10);

export class ProofError extends Error {
  constructor(message: string, public readonly status = 400) {
    super(message);
  }
}

/** Projects follow the roadmap's path, or the first career path if there is no roadmap yet. */
export async function projectsInput(row: ProfileRow, pathId?: string): Promise<{ input: ProjectsInput; careersCreatedAt: string } | null> {
  const careers = await latestCareers(row.id);
  if (!careers) return null;
  // A path asked for by the page (often from a URL) must be one of this person's own paths.
  if (pathId !== undefined && !careers.careers.paths.some((p) => p.id === pathId)) {
    throw new ProofError("That career path isn't in your list. Pick one of your career paths.", 404);
  }
  const wanted = pathId ?? (await latestRoadmap(row.id))?.pathId;
  const path = careers.careers.paths.find((p) => p.id === wanted) ?? careers.careers.paths[0];
  if (!path) return null;
  const names = new Map(careers.skills.map((s) => [s.id, s.name]));
  const haveSkills = path.matchedSkills.map((m) => names.get(m.skillId)).filter((n): n is string => !!n);
  return { input: { path, haveSkills, ageBand: profileAbout(row).ageBand }, careersCreatedAt: careers.createdAt };
}

export async function latestProjects(profileId: string): Promise<StoredProjects | null> {
  const [row] = await (await getDb())
    .select()
    .from(schema.analyses)
    .where(and(eq(schema.analyses.profileId, profileId), eq(schema.analyses.kind, KIND)))
    .orderBy(desc(schema.analyses.createdAt))
    .limit(1);
  const data = row?.data as StoredProjects | undefined;
  return data?.version === 1 ? data : null;
}

export type ProofView = Record<string, ProofEntry & { files: UploadView[] }>;

type StoredProof = { projectsId: string | null; items: ProjectProof["items"]; archive: ArchivedProof[] };

/** The saved proof record. Older records (before steps and the archive) load with empty defaults. */
export function storedProof(row: Pick<ProfileRow, "projectProof">): StoredProof {
  const parsed = projectProofSchema.safeParse(row.projectProof);
  return parsed.success ? parsed.data : { projectsId: null, items: {}, archive: [] };
}

const proofUploads = async (profileId: string) => new Map((await listUploads(profileId)).filter((u) => u.kind === "proof").map((u) => [u.id, u]));

/** Drop files that no longer exist; a project marked done whose proof was removed goes back to in progress. */
function settle(entry: ProofEntry, files: Map<string, UploadView>, stepCount: number): ProofEntry & { files: UploadView[] } {
  const kept = entry.uploadIds.filter((id) => files.has(id));
  const stepsDone = [...new Set(entry.stepsDone)].filter((i) => i < stepCount).sort((a, b) => a - b);
  const fixed = { ...entry, uploadIds: kept, stepsDone };
  if (fixed.status === "done" && !hasProof(fixed)) fixed.status = "in-progress";
  return { ...fixed, files: kept.map((id) => files.get(id)!) };
}

/** The person's proof for the current projects, with files that still exist. */
export async function proofFor(row: ProfileRow, projects: StoredProjects | null): Promise<ProofView> {
  if (!projects) return {};
  const stored = storedProof(row);
  const items = stored.projectsId === projects.id ? stored.items : {};
  const files = await proofUploads(row.id);
  const view: ProofView = {};
  for (const p of projects.projects.projects) view[p.id] = settle(proofEntrySchema.parse(items[p.id] ?? {}), files, p.steps.length);
  return view;
}

export type CompletedProject = {
  id: string;
  title: string;
  summary: string;
  pathTitle: string;
  skills: string[];
  note: string;
  link: string | null;
  files: UploadView[];
  completedAt: string | null;
};

/** Finished projects with proof, for My Profile: the current list first, then finished work from earlier lists. */
export async function completedProjects(row: ProfileRow): Promise<CompletedProject[]> {
  const projects = await latestProjects(row.id);
  const stored = storedProof(row);
  const files = await proofUploads(row.id);
  const out: CompletedProject[] = [];
  if (projects) {
    const view = await proofFor(row, projects);
    for (const p of projects.projects.projects) {
      const e = view[p.id];
      if (!e || !isCompleted(e)) continue;
      out.push({ id: `${projects.id}:${p.id}`, title: p.title, summary: p.summary, pathTitle: projects.pathTitle, skills: p.skills.map((s) => s.skill), note: e.note, link: e.link, files: e.files, completedAt: e.updatedAt });
    }
  }
  for (const a of stored.archive) {
    if (projects && a.projectsId === projects.id) continue;
    const e = settle(a.entry, files, 6);
    if (!isCompleted(e)) continue;
    out.push({ id: `${a.projectsId}:${a.projectId}`, title: a.title, summary: a.summary, pathTitle: a.pathTitle, skills: a.skills, note: e.note, link: e.link, files: e.files, completedAt: e.updatedAt });
  }
  return out;
}

async function saveProof(row: ProfileRow, proof: StoredProof & { projectsId: string }, updatedAt: string) {
  await (await getDb()).update(schema.profiles).set({ projectProof: proof satisfies ProjectProof, updatedAt }).where(eq(schema.profiles.id, row.id));
}

/** Save the person's own proof for one project. Links and files from under-18s need a guardian's agreement first. */
export async function updateProof(row: ProfileRow, update: ProofUpdate): Promise<ProofView> {
  const projects = await latestProjects(row.id);
  if (!projects) throw new ProofError("Get your projects first.", 409);
  if (!projects.projects.projects.some((p) => p.id === update.projectId)) throw new ProofError("That project isn't in your list.", 404);

  const current = await proofFor(row, projects);
  const { files: _files, ...entry } = current[update.projectId];
  void _files;
  const next: ProofEntry = { ...entry };

  const sharing = canShareEvidence(profileAbout(row));
  if (update.note !== undefined) next.note = update.note.replace(/\r\n/g, "\n").trim();
  if (update.link !== undefined) {
    if (update.link === null || update.link.trim() === "") next.link = null;
    else {
      if (!sharing) throw new ProofError("Ask a parent or guardian to agree before you share links.", 403);
      const checked = validatePublicLink("other", update.link);
      if ("error" in checked) throw new ProofError(checked.error, 422);
      next.link = checked.url;
    }
  }
  if (update.uploadIds !== undefined) {
    const own = new Set((await listUploads(row.id)).filter((u) => u.kind === "proof").map((u) => u.id));
    const ids = [...new Set(update.uploadIds)];
    if (ids.some((id) => !own.has(id))) throw new ProofError("One of those files wasn't found.", 404);
    if (ids.length > entry.uploadIds.length && !sharing) throw new ProofError("Ask a parent or guardian to agree before you share files.", 403);
    // A file belongs to one project only.
    for (const [pid, e] of Object.entries(current)) if (pid !== update.projectId && ids.some((id) => e.uploadIds.includes(id))) throw new ProofError("That file is already used for another project.", 409);
    if (storedProof(row).archive.some((a) => ids.some((id) => a.entry.uploadIds.includes(id)))) throw new ProofError("That file is already used for another project.", 409);
    next.uploadIds = ids;
  }
  if (update.stepsDone !== undefined) {
    const steps = projects.projects.projects.find((p) => p.id === update.projectId)!.steps.length;
    if (update.stepsDone.some((i) => i >= steps)) throw new ProofError("That step isn't in this project.", 422);
    next.stepsDone = [...new Set(update.stepsDone)].sort((a, b) => a - b);
    // Ticking a step starts the project; it never finishes it.
    if (next.status === "not-started" && next.stepsDone.length) next.status = "in-progress";
  }
  if (update.status !== undefined) next.status = update.status;
  if (next.status === "done" && !hasProof(next)) {
    throw new ProofError("Add some proof first: a short write-up, a link or a photo of your work.", 422);
  }
  if (next.status === "not-started" && (hasProof(next) || next.note)) next.status = "in-progress";
  next.updatedAt = new Date().toISOString();

  const items: ProjectProof["items"] = {};
  for (const [pid, e] of Object.entries(current)) {
    const { files: _f, ...rest } = e;
    void _f;
    items[pid] = rest;
  }
  items[update.projectId] = next;
  const proof = { projectsId: projects.id, items, archive: storedProof(row).archive };
  await saveProof(row, proof, next.updatedAt);
  return proofFor({ ...row, projectProof: proof }, projects);
}

async function runsToday(profileId: string): Promise<number> {
  const since = new Date(Date.now() - 86_400_000).toISOString();
  const [row] = await (await getDb())
    .select({ n: count() })
    .from(schema.analyses)
    .where(and(eq(schema.analyses.profileId, profileId), eq(schema.analyses.kind, KIND), gte(schema.analyses.createdAt, since)));
  return row?.n ?? 0;
}

async function callModel(input: ProjectsInput): Promise<ModelProjects | null> {
  const response = await anthropic().beta.messages.parse({
    model: AI_MODEL,
    max_tokens: 16000,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    output_config: { effort: "medium", format: betaZodOutputFormat(modelProjectsSchema) },
    system: PROJECTS_SYSTEM_PROMPT,
    messages: [{ role: "user", content: buildProjectsUserMessage(input) }],
  });
  if (response.stop_reason === "refusal") {
    throw new AiError("Model refused projects", "We couldn't suggest projects. Please try another career path.", 422);
  }
  if (response.stop_reason === "max_tokens") return null;
  return response.parsed_output ?? null;
}

/** Before a new project list replaces the old one, keep the old list's finished work so it still shows on My Profile. */
async function archiveFinished(row: ProfileRow, old: StoredProjects | null, now: string) {
  if (!old) return;
  const stored = storedProof(row);
  if (stored.projectsId !== old.id) return;
  const view = await proofFor(row, old);
  const finished: ArchivedProof[] = [];
  for (const p of old.projects.projects) {
    const e = view[p.id];
    if (!e || !isCompleted(e)) continue;
    const { files: _f, ...entry } = e;
    void _f;
    finished.push({ projectsId: old.id, projectId: p.id, pathTitle: old.pathTitle, title: p.title, summary: p.summary, skills: p.skills.map((s) => s.skill), entry });
  }
  // Nothing is ever trimmed. Re-archiving the same list replaces its own entries rather than duplicating them.
  const archive = [...finished, ...stored.archive.filter((a) => a.projectsId !== old.id)];
  await saveProof(row, { projectsId: old.id, items: stored.items, archive }, now);
}

/**
 * Concurrent runs:
 * - the same person and the same career path share one job, so a refresh or a double click can't make two lists;
 * - different paths for the same person wait their turn, so each gets its own path's projects and each run
 *   sees (and archives) the list the previous one made.
 */
const inflight = new Map<string, Promise<StoredProjects>>();
const queues = new Map<string, Promise<unknown>>();

const freshRow = async (id: string): Promise<ProfileRow> => {
  const [row] = await (await getDb()).select().from(schema.profiles).where(eq(schema.profiles.id, id));
  if (!row) throw new ProofError("Please tell us what you've done first.", 409);
  return row;
};

/** Suggest projects for a career path. Reuses the latest ones when nothing changed. */
export async function runProjects(row: ProfileRow, { pathId, force = false }: { pathId?: string; force?: boolean } = {}): Promise<StoredProjects> {
  // Resolve (and check) the path first, so the key names the real path, whether it was asked for or defaulted.
  const found = await projectsInput(row, pathId);
  if (!found) throw new AiError("Projects not ready", "See your career paths first, then we can suggest projects.", 409);
  const resolved = found.input.path.id;
  const key = `${row.id}:${resolved}`;
  const running = inflight.get(key);
  if (running) return running;

  const previous = queues.get(row.id) ?? Promise.resolve();
  // Each job reloads the profile, since the job before it may have changed the saved proof.
  const job = previous.catch(() => undefined).then(async () => makeProjects(await freshRow(row.id), { pathId: resolved, force }));
  const settled = job.catch(() => undefined);
  inflight.set(key, job);
  queues.set(row.id, settled);
  void settled.then(() => {
    if (inflight.get(key) === job) inflight.delete(key);
    if (queues.get(row.id) === settled) queues.delete(row.id);
  });
  return job;
}

async function makeProjects(row: ProfileRow, { pathId, force = false }: { pathId?: string; force?: boolean }): Promise<StoredProjects> {
  const found = await projectsInput(row, pathId);
  if (!found) throw new AiError("Projects not ready", "See your career paths first, then we can suggest projects.", 409);
  const { input, careersCreatedAt } = found;

  const mode = aiMode();
  const existing = await latestProjects(row.id);
  if (!force && existing && existing.pathId === input.path.id && existing.careersCreatedAt === careersCreatedAt && existing.mode === mode && !existing.withdrawn) return existing;
  if ((await runsToday(row.id)) >= DAILY_LIMIT) {
    throw new AiError("Daily projects limit reached", "You've reached today's limit. Please try again tomorrow.", 429);
  }

  let validated: ValidatedProjects | null = null;
  // The person's own words: AI text may only repeat figures found here.
  const own = await personTexts(row);
  if (mode === "demo") {
    validated = validateProjects(buildDemoProjects(input), input, own);
  } else {
    try {
      for (let attempt = 0; attempt < 2 && !validated; attempt++) {
        const raw = await callModel(input);
        if (raw) validated = validateProjects(raw, input, own);
        if (!validated) console.warn(`[projects] attempt ${attempt + 1} produced no valid result`);
      }
    } catch (error) {
      const aiError = toAiError(error);
      console.error("[projects]", aiError.message);
      throw aiError;
    }
  }
  if (!validated) throw new AiError("No valid projects", "We couldn't suggest projects for this path. Please try again.", 422);

  const stored: StoredProjects = {
    version: 1,
    id: randomUUID(),
    projects: validated.projects,
    pathId: input.path.id,
    pathTitle: input.path.title,
    mode,
    careersCreatedAt,
    createdAt: new Date().toISOString(),
    removedClaims: validated.removedClaims,
  };
  await archiveFinished(row, existing, stored.createdAt);
  await (await getDb())
    .insert(schema.analyses)
    .values({ id: randomUUID(), profileId: row.id, kind: KIND, mode, inputHash: `${input.path.id}:${careersCreatedAt}`, data: stored, createdAt: stored.createdAt });
  return stored;
}
