import "server-only";

/**
 * Cloudflare Workers AI's free plan, used to read what people write on Discover Skills when there is no Anthropic key.
 * All models share one free daily allowance (10,000 "neurons", reset at midnight UTC). Past it, requests fail and
 * nothing is charged, so the caller falls back to the rules. CLOUDFLARE_AI_MODELS changes the models without a release.
 */
const DEFAULT_MODELS = "@cf/openai/gpt-oss-120b,@cf/openai/gpt-oss-20b";
const TIMEOUT_MS = 60_000;
/** Includes the model's thinking. Cloudflare stops at 256 when this isn't set. */
const MAX_ANSWER_TOKENS = 4_000;

const setting = (name: string) => process.env[name]?.trim() ?? "";

export const cloudflareReady = () => setting("SKILLBRIDGE_AI_MODE") !== "demo" && !!setting("CLOUDFLARE_ACCOUNT_ID") && !!setting("CLOUDFLARE_AI_TOKEN");

export const cloudflareModels = () => (setting("CLOUDFLARE_AI_MODELS") || DEFAULT_MODELS).split(",").map((m) => m.trim()).filter(Boolean);

/** The JSON object in an answer, even when the model wraps it in a code fence or adds a sentence. */
export function jsonIn(content: unknown): unknown {
  if (typeof content !== "string") return content ?? null;
  const [from, to] = [content.indexOf("{"), content.lastIndexOf("}")];
  if (from < 0 || to < from) return null;
  try {
    return JSON.parse(content.slice(from, to + 1));
  } catch {
    return null;
  }
}

/** `code` says why there's no value: an HTTP status, "timeout", "network", "answer" or "account-id". Safe to show. */
export type CloudflareAnswer<T> = { value: T; code?: undefined } | { value: null; code: string };

/**
 * Ask each model in turn until one gives an answer that `read` can use. Never throws.
 * The JSON shape goes in the prompt as well as in response_format, which Cloudflare doesn't enforce on every model.
 */
export async function askCloudflare<T>(args: { schema: Record<string, unknown>; system: string; user: string; read: (answer: unknown) => T | null }): Promise<CloudflareAnswer<T>> {
  const account = setting("CLOUDFLARE_ACCOUNT_ID");
  if (!/^[0-9a-f]{32}$/i.test(account)) {
    console.warn("[cloudflare] CLOUDFLARE_ACCOUNT_ID should be 32 letters and numbers");
    return { value: null, code: "account-id" };
  }
  const base = setting("CLOUDFLARE_AI_URL") || "https://api.cloudflare.com/client/v4";
  const messages = [
    { role: "system", content: `${args.system}\n\nAnswer with one JSON object that follows this JSON Schema, and nothing else:\n${JSON.stringify(args.schema)}` },
    { role: "user", content: args.user },
  ];
  const ask = (model: string, extras: object) =>
    fetch(`${base}/accounts/${account}/ai/v1/chat/completions`, {
      method: "POST",
      signal: AbortSignal.timeout(TIMEOUT_MS),
      headers: { Authorization: `Bearer ${setting("CLOUDFLARE_AI_TOKEN")}`, "Content-Type": "application/json" },
      body: JSON.stringify({ model, messages, max_tokens: MAX_ANSWER_TOKENS, ...extras }),
    });

  let code = "answer";
  for (const model of cloudflareModels()) {
    try {
      let res = await ask(model, { response_format: { type: "json_object" }, ...(model.includes("gpt-oss") ? { reasoning_effort: "low" } : {}) });
      // Not every model takes those two settings; the prompt alone is enough to try again.
      if (res.status === 400 || res.status === 422) res = await ask(model, {});
      if (!res.ok) {
        // The body can repeat what the person wrote, so only the status is logged.
        code = String(res.status);
        console.warn(`[cloudflare] ${model} answered ${res.status}`);
        // A wrong token fails the same way on every model.
        if (res.status === 401 || res.status === 403) break;
        continue;
      }
      const body = (await res.json()) as { choices?: Array<{ message?: { content?: unknown } }> };
      const value = args.read(jsonIn(body.choices?.[0]?.message?.content));
      if (value) return { value };
      code = "answer";
      console.warn(`[cloudflare] ${model} gave no usable answer`);
    } catch (error) {
      code = (error as Error).name === "TimeoutError" ? "timeout" : "network";
      console.warn(`[cloudflare] ${model} failed: ${(error as Error).name}`);
    }
  }
  return { value: null, code };
}
