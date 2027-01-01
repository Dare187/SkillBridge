import "server-only";
import { createHash, randomUUID } from "node:crypto";
import { and, desc, eq, gte, count } from "drizzle-orm";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import type Anthropic from "@anthropic-ai/sdk";
import { getDb, schema } from "@/lib/db";
import type { ProfileRow } from "@/lib/db/schema";
import { AI_MODEL, AiError, aiMode, anthropic, toAiError } from "@/lib/ai/client";
import { canShareEvidence, isMinor, type About } from "@/lib/about/schema";
import { cloudflareReady } from "@/lib/ai/cloudflare";
import { discoveryReadiness } from "@/lib/discovery/readiness";
import { buildDemoAnalysis } from "@/lib/skills/demo";
import { cloudflareSkillAnalysis } from "@/lib/skills/cloudflare";
import { buildSkillsUserMessage, SKILLS_SYSTEM_PROMPT } from "@/lib/skills/prompt";
import {
  modelSkillAnalysisSchema,
  skillReviewSchema,
  type ModelSkillAnalysis,
  type SkillReview,
  type StoredSkillAnalysis,
} from "@/lib/skills/schema";
import { collectSources, type DiscoveryInput, type EvidenceSource } from "@/lib/skills/sources";
import { validateSkillAnalysis } from "@/lib/skills/validate";
import { connectionEvidence, stripAccountEvidence } from "./connections";
import { profileView } from "./profile-view";
import { listUploadRows, uploadContent } from "./uploads";

const KIND = "skills";
/** Raise this when lib/skills/demo.ts or own-words.ts changes, so people are offered a fresh result. */
const RULES_VERSION = 2;
const DAILY_LIMIT = Number(process.env.SKILLBRIDGE_DAILY_ANALYSIS_LIMIT ?? 10);
/** Cloudflare's free allowance is shared by everyone, so each person gets a few AI readings a day; after that the rules answer. */
const CLOUDFLARE_DAILY_LIMIT = 3;

/**
 * What finds this person's skills. Cloudflare's services aren't meant for under-18s, so only adults' words go to it,
 * never those of someone under 18 or whose age we don't know. The fictional demo profile never uses it.
 */
export function skillsEngine(about: About): "anthropic" | "cloudflare" | "rules" {
  if (aiMode() === "live") return "anthropic";
  return cloudflareReady() && !about.demo && !!about.ageBand && !isMinor(about.ageBand) ? "cloudflare" : "rules";
}

/** The API accepts base64 images up to 5 MB, which is about 3.7 MB of raw bytes. */
const MAX_IMAGE_BYTES = 3_700_000;

type ImageMeta = { id: string; profileId: string; name: string; mimeType: string; sizeBytes: number };

/**
 * The person's own words: everything they shared (answers, stories, links, documents) plus what they wrote
 * when correcting their skills. AI text may only use figures that appear here (see lib/ai/figures).
 */
export async function personTexts(row: ProfileRow): Promise<string[]> {
  const sources = collectSources(await discoveryInput(row));
  const decisions = Object.values(skillReview(row));
  return [
    ...sources.map((s) => `${s.label} ${s.text}`),
    ...decisions.flatMap((d) => [d.name ?? "", d.explanation ?? "", ...(d.addedEvidence ?? [])]),
  ];
}

/** Everything the person has shared that the analysis may use, gathered from the profile. */
export async function discoveryInput(row: ProfileRow): Promise<DiscoveryInput & { imageFiles: ImageMeta[] }> {
  const view = await profileView(row);
  // Files and links from an under-18 are used only once a guardian has agreed.
  const sharing = canShareEvidence(view.about);
  const uploads = sharing ? await listUploadRows(row.id) : [];
  const documents = uploads
    .filter((u) => u.extractedText)
    .map((u) => ({ id: u.id, kind: (u.kind === "cv" ? "cv" : "portfolio") as "cv" | "portfolio", name: u.originalName, text: u.extractedText! }));
  const imageFiles = uploads
    .filter((u) => u.mimeType.startsWith("image/") && u.sizeBytes <= MAX_IMAGE_BYTES)
    .map((u) => ({ id: u.id, name: u.originalName, profileId: row.id, mimeType: u.mimeType, sizeBytes: u.sizeBytes }));
  return {
    experience: view.experience,
    activities: view.activities,
    links: sharing ? view.links : [],
    ageBand: view.about.ageBand,
    // Connected accounts count as shared evidence too, so the same guardian rule applies.
    accounts: sharing ? await connectionEvidence(row.id) : [],
    documents,
    images: imageFiles.map(({ id, name }) => ({ id, name })),
    imageFiles,
    addedEvidence: await addedEvidence(row),
  };
}

/** Examples written on the skills page, for skills that are still in the profile. */
async function addedEvidence(row: ProfileRow): Promise<NonNullable<DiscoveryInput["addedEvidence"]>> {
  const review = skillReview(row);
  const analysis = await latestSkillAnalysis(row.id);
  const names = new Map((analysis?.analysis.skills ?? []).map((s) => [s.id, s.name]));
  return Object.entries(review).flatMap(([skillId, d]) =>
    d.status === "removed" ? [] : (d.addedEvidence ?? []).map((text) => ({ skillId, skillName: d.name ?? names.get(skillId) ?? skillId, text })),
  );
}

/** Hash of the analysis inputs, used to reuse a result and to tell the person when it's out of date. */
export function inputHash(input: DiscoveryInput): string {
  const key = {
    experience: input.experience,
    ageBand: input.ageBand,
    activities: { ...input.activities, selected: [...input.activities.selected].sort() },
    links: input.links.map((l) => l.url).sort(),
    documents: input.documents.map((d) => d.id).sort(),
    images: input.images.map((i) => i.id).sort(),
    accounts: input.accounts.map((a) => ({ platform: a.platform, items: a.data.items.map((i) => i.text), bio: a.data.profile.bio })),
    // Left out when empty so analyses saved before this field existed aren't marked out of date.
    // Results from the rules are out of date once the rules learn new skills. AI results aren't affected.
    ...(aiMode() === "demo" ? { rules: RULES_VERSION } : {}),
    ...(input.addedEvidence?.length ? { added: input.addedEvidence.map((e) => [e.skillId, e.text]) } : {}),
  };
  return createHash("sha256").update(JSON.stringify(key)).digest("hex").slice(0, 32);
}

export async function latestSkillAnalysis(profileId: string): Promise<StoredSkillAnalysis | null> {
  // YouTube data may be kept for at most 30 days, including quotes from it inside saved analyses.
  await stripAccountEvidence(profileId, "youtube", new Date(Date.now() - 30 * 86_400_000).toISOString());
  const row = await (await getDb())
    .select()
    .from(schema.analyses)
    .where(and(eq(schema.analyses.profileId, profileId), eq(schema.analyses.kind, KIND)))
    .orderBy(desc(schema.analyses.createdAt))
    .limit(1)
    .then((r) => r[0]);
  const data = row?.data as StoredSkillAnalysis | undefined;
  // Analyses from before Screen 3 used a different shape; treat them as missing so a fresh one is made.
  return data?.version === 3 ? data : null;
}

export function skillReview(row: ProfileRow): SkillReview {
  const parsed = skillReviewSchema.safeParse(row.skillReview ?? {});
  return parsed.success ? parsed.data : {};
}

async function analysesToday(profileId: string, mode?: "live"): Promise<number> {
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const row = await (await getDb())
    .select({ n: count() })
    .from(schema.analyses)
    .where(and(eq(schema.analyses.profileId, profileId), eq(schema.analyses.kind, KIND), gte(schema.analyses.createdAt, since), mode ? eq(schema.analyses.mode, mode) : undefined))
    .limit(1)
    .then((r) => r[0]);
  return row?.n ?? 0;
}

async function imageBlocks(images: ImageMeta[]): Promise<Anthropic.Beta.BetaContentBlockParam[]> {
  const blocks: Anthropic.Beta.BetaContentBlockParam[] = [];
  for (const img of images) {
    try {
      const bytes = await uploadContent(img.profileId, img.id);
      if (!bytes) continue;
      const data = bytes.toString("base64");
      blocks.push({ type: "text", text: `Image for sourceId "image:${img.id}" (${img.name}):` });
      blocks.push({
        type: "image",
        source: { type: "base64", media_type: img.mimeType as "image/png" | "image/jpeg" | "image/webp", data },
      });
    } catch (error) {
      console.warn("[skills] could not read image", img.id, error);
    }
  }
  return blocks;
}

async function callModel(input: DiscoveryInput, sources: EvidenceSource[], images: Anthropic.Beta.BetaContentBlockParam[]): Promise<ModelSkillAnalysis | null> {
  const response = await anthropic().beta.messages.parse({
    model: AI_MODEL,
    max_tokens: 16000,
    betas: ["server-side-fallback-2026-07-01"],
    // If the primary model declines, the API retries on a suitable fallback model in the same call.
    fallbacks: "default",
    output_config: { effort: "medium", format: betaZodOutputFormat(modelSkillAnalysisSchema) },
    system: SKILLS_SYSTEM_PROMPT,
    messages: [
      {
        role: "user",
        content: [{ type: "text", text: buildSkillsUserMessage(sources, input.experience, input.ageBand) }, ...images],
      },
    ],
  });

  if (response.stop_reason === "refusal") {
    throw new AiError("Model refused skills analysis", "We couldn't analyse what you shared. Please review it and try again.", 422);
  }
  if (response.stop_reason === "max_tokens") return null;
  return response.parsed_output ?? null;
}

/**
 * Run (or reuse) the skills analysis for a profile. AI output is validated against the
 * person's own words before it is stored; one retry is made if validation fails.
 */
export async function runSkillAnalysis(row: ProfileRow, { force = false, ai = true }: { force?: boolean; /** False when the person asked for no AI. */ ai?: boolean } = {}): Promise<StoredSkillAnalysis> {
  const input = await discoveryInput(row);
  const { about } = await profileView(row);
  if (!discoveryReadiness(input.experience, input.activities, about).ready) {
    throw new AiError("Discovery not ready", "Please tell us what you've done first, then we can look for your skills.", 409);
  }

  const engine = skillsEngine(about);
  const useCloudflare = engine === "cloudflare" && ai;
  let mode: "live" | "demo" = engine === "anthropic" || useCloudflare ? "live" : "demo";
  const hash = inputHash(input);
  const existing = await latestSkillAnalysis(row.id);
  if (!force && existing && existing.inputHash === hash && existing.mode === mode) return existing;

  if (await analysesToday(row.id) >= DAILY_LIMIT) {
    throw new AiError("Daily analysis limit reached", "You've reached today's analysis limit. Please try again tomorrow.", 429);
  }

  const sources = collectSources(input);
  let validated: ReturnType<typeof validateSkillAnalysis> = null;
  let aiCode: string | undefined = "daily-limit";
  if (useCloudflare) {
    if ((await analysesToday(row.id, "live")) < CLOUDFLARE_DAILY_LIMIT) ({ value: validated, code: aiCode } = await cloudflareSkillAnalysis(sources, about));
    // Never swap an AI result for the same answers with a weaker one from the rules.
    if (!validated && existing?.mode === "live" && existing.inputHash === hash) return { ...existing, aiBusy: true, aiCode };
    if (!validated) mode = "demo";
  }
  if (validated) {
    // Cloudflare answered.
  } else if (mode === "demo") {
    validated = validateSkillAnalysis(buildDemoAnalysis(sources), sources);
  } else {
    try {
      const images = await imageBlocks(input.imageFiles);
      for (let attempt = 0; attempt < 2 && !validated; attempt++) {
        const raw = await callModel(input, sources, images);
        if (raw) validated = validateSkillAnalysis(raw, sources);
        if (!validated) console.warn(`[skills] attempt ${attempt + 1} produced no valid result`);
      }
    } catch (error) {
      const aiError = toAiError(error);
      console.error("[skills]", aiError.message);
      throw aiError;
    }
  }

  if (!validated) {
    throw new AiError(
      "No valid skills after validation",
      mode === "demo"
        ? "We couldn't match a skill to what you wrote yet. Go back and say what you do and how, for example “I repair phones and test them for customers”."
        : "We couldn't find clear evidence of skills yet. Try answering the follow-up questions or adding a short story about something you've done.",
      422,
    );
  }

  const stored: StoredSkillAnalysis = {
    version: 3,
    analysis: validated.analysis,
    mode,
    ...(useCloudflare ? (mode === "live" ? { engine: "cloudflare" as const } : { aiBusy: true, aiCode }) : {}),
    inputHash: hash,
    createdAt: new Date().toISOString(),
    removedClaims: validated.removedClaims,
  };
  await (await getDb())
    .insert(schema.analyses)
    .values({ id: randomUUID(), profileId: row.id, kind: KIND, mode, inputHash: hash, data: stored, createdAt: stored.createdAt });
  return stored;
}
