import "server-only";
import type { z } from "zod";
import { z as zod } from "zod";

/**
 * Groq's free AI plan, used to read what people write on Discover Skills when there is no Anthropic key.
 * Each model has its own free allowance, so the next one is tried when the first is busy; if none answers,
 * the caller falls back to the rules. Groq retires models often: set GROQ_MODELS to change them without a release.
 */
const DEFAULT_MODELS = "openai/gpt-oss-120b,openai/gpt-oss-20b";
const TIMEOUT_MS = 30_000;
/** The free plan allows about 8,000 tokens a minute per model, counting the question and this allowance for the answer. */
const MAX_ANSWER_TOKENS = 3_000;

export function groqReady(): boolean {
  const key = process.env.GROQ_API_KEY?.trim();
  return process.env.SKILLBRIDGE_AI_MODE !== "demo" && !!key && !/placeholder|replace|your[-_ ]?key|changeme|xxx/i.test(key);
}

export const groqModels = () => (process.env.GROQ_MODELS?.trim() || DEFAULT_MODELS).split(",").map((m) => m.trim()).filter(Boolean);

/** Ask each model in turn until one gives an answer that `accept` can use. Returns null when none does; never throws. */
export async function askGroq<S extends z.ZodType, T>(args: { name: string; schema: S; system: string; user: string; accept: (value: z.infer<S>) => T | null }): Promise<T | null> {
  const { $schema: _unused, ...jsonSchema } = zod.toJSONSchema(args.schema) as Record<string, unknown>;
  void _unused;
  for (const model of groqModels()) {
    try {
      const res = await fetch(`${process.env.GROQ_BASE_URL ?? "https://api.groq.com/openai/v1"}/chat/completions`, {
        method: "POST",
        signal: AbortSignal.timeout(TIMEOUT_MS),
        headers: { Authorization: `Bearer ${process.env.GROQ_API_KEY!.trim()}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          model,
          max_completion_tokens: MAX_ANSWER_TOKENS,
          ...(model.includes("gpt-oss") ? { reasoning_effort: "low" } : {}),
          messages: [
            { role: "system", content: args.system },
            { role: "user", content: args.user },
          ],
          response_format: { type: "json_schema", json_schema: { name: args.name, strict: true, schema: jsonSchema } },
        }),
      });
      if (!res.ok) {
        // The body can repeat what the person wrote, so only the status and error code are logged.
        const code = ((await res.json().catch(() => null)) as { error?: { code?: string } } | null)?.error?.code;
        console.warn(`[groq] ${model} answered ${res.status}${code ? ` (${code})` : ""}`);
        // A wrong key fails the same way on every model.
        if (res.status === 401) return null;
        continue;
      }
      const answer = (await res.json()) as { choices?: Array<{ message?: { content?: string } }> };
      const parsed = args.schema.safeParse(JSON.parse(answer.choices?.[0]?.message?.content ?? "null"));
      const value = parsed.success ? args.accept(parsed.data) : null;
      if (value) return value;
      console.warn(`[groq] ${model} gave no usable answer`);
    } catch (error) {
      console.warn(`[groq] ${model} failed: ${(error as Error).name}`);
    }
  }
  return null;
}
