import "server-only";
import { personTexts } from "./skills-service";
import { createHash, randomUUID } from "node:crypto";
import { and, count, desc, eq, gte } from "drizzle-orm";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { getDb, schema } from "@/lib/db";
import type { ProfileRow } from "@/lib/db/schema";
import { AI_MODEL, AiError, aiMode, anthropic, toAiError } from "@/lib/ai/client";
import { buildDemoCareers } from "@/lib/careers/demo";
import { buildCareersUserMessage, CAREERS_SYSTEM_PROMPT } from "@/lib/careers/prompt";
import { modelCareersSchema, type CareersInput, type ModelCareers, type StoredCareers } from "@/lib/careers/schema";
import { validateCareers, type ValidatedCareers } from "@/lib/careers/validate";
import { profileView } from "./profile-view";
import { insightsHash, insightsInput, latestInsights, type InsightsReadiness } from "./insights-service";

const KIND = "careers";
const DAILY_LIMIT = Number(process.env.SKILLBRIDGE_DAILY_ANALYSIS_LIMIT ?? 10);

/** Career paths use the same inputs as the combined profile (skills, preferences, age, interests). */
export async function careersInput(row: ProfileRow): Promise<{ input: CareersInput | null; readiness: InsightsReadiness }> {
  const { input, readiness } = await insightsInput(row);
  if (!input) return { input: null, readiness };
  const [insights, view] = await Promise.all([latestInsights(row.id), profileView(row)]);
  const education = view.experience.education.map(({ title, organisation, period, description }) => ({ title, organisation, period, description: description.slice(0, 400) }));
  return { input: { ...input, directions: insights?.insights.directions.map((d) => d.name) ?? [], education }, readiness };
}

export const careersHash = (input: CareersInput) => `${insightsHash(input)}:${createHash("sha256").update(JSON.stringify(input.education ?? [])).digest("hex").slice(0, 8)}`;

export async function latestCareers(profileId: string): Promise<StoredCareers | null> {
  const [row] = await (await getDb())
    .select()
    .from(schema.analyses)
    .where(and(eq(schema.analyses.profileId, profileId), eq(schema.analyses.kind, KIND)))
    .orderBy(desc(schema.analyses.createdAt))
    .limit(1);
  const data = row?.data as (StoredCareers & { withdrawn?: unknown }) | undefined;
  // A withdrawn result (built on a since-disconnected account) is gone until made again.
  return data?.version === 1 && !data.withdrawn ? data : null;
}

async function runsToday(profileId: string): Promise<number> {
  const since = new Date(Date.now() - 86_400_000).toISOString();
  const [row] = await (await getDb())
    .select({ n: count() })
    .from(schema.analyses)
    .where(and(eq(schema.analyses.profileId, profileId), eq(schema.analyses.kind, KIND), gte(schema.analyses.createdAt, since)));
  return row?.n ?? 0;
}

async function callModel(input: CareersInput): Promise<ModelCareers | null> {
  const response = await anthropic().beta.messages.parse({
    model: AI_MODEL,
    max_tokens: 16000,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    output_config: { effort: "medium", format: betaZodOutputFormat(modelCareersSchema) },
    system: CAREERS_SYSTEM_PROMPT,
    messages: [{ role: "user", content: buildCareersUserMessage(input) }],
  });
  if (response.stop_reason === "refusal") {
    throw new AiError("Model refused careers", "We couldn't suggest career paths. Please review your skills and try again.", 422);
  }
  if (response.stop_reason === "max_tokens") return null;
  return response.parsed_output ?? null;
}

/** Build (or reuse) career paths. Output is validated against the person's own skills before saving. */
export async function runCareers(row: ProfileRow, { force = false }: { force?: boolean } = {}): Promise<StoredCareers> {
  const { input, readiness } = await careersInput(row);
  if (!input) {
    const message = readiness.missing.includes("skills")
      ? "Find and review your skills first, then we can suggest career paths."
      : "Finish the work-preference check first, then we can suggest career paths.";
    throw new AiError("Careers not ready", message, 409);
  }

  const mode = aiMode();
  const hash = careersHash(input);
  const existing = await latestCareers(row.id);
  if (!force && existing && existing.inputHash === hash && existing.mode === mode) return existing;
  if ((await runsToday(row.id)) >= DAILY_LIMIT) {
    throw new AiError("Daily careers limit reached", "You've reached today's limit. Please try again tomorrow.", 429);
  }

  let validated: ValidatedCareers | null = null;
  // The person's own words: AI text may only repeat figures found here.
  const own = await personTexts(row);
  if (mode === "demo") {
    validated = validateCareers(buildDemoCareers(input), input, own);
  } else {
    try {
      for (let attempt = 0; attempt < 2 && !validated; attempt++) {
        const raw = await callModel(input);
        if (raw) validated = validateCareers(raw, input, own);
        if (!validated) console.warn(`[careers] attempt ${attempt + 1} produced no valid result`);
      }
    } catch (error) {
      const aiError = toAiError(error);
      console.error("[careers]", aiError.message);
      throw aiError;
    }
  }
  if (!validated) {
    throw new AiError(
      "No valid careers",
      "We couldn't match career paths to your skills yet. Try confirming a few skills or adding more experience.",
      422,
    );
  }

  const stored: StoredCareers = {
    version: 1,
    careers: validated.careers,
    mode,
    inputHash: hash,
    createdAt: new Date().toISOString(),
    removedClaims: validated.removedClaims,
    skills: input.skills.map(({ id, name, type, confirmed, application }) => ({ id, name, type, confirmed, application })),
  };
  await (await getDb())
    .insert(schema.analyses)
    .values({ id: randomUUID(), profileId: row.id, kind: KIND, mode, inputHash: hash, data: stored, createdAt: stored.createdAt });
  return stored;
}
