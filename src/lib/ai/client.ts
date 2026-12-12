import "server-only";
import Anthropic from "@anthropic-ai/sdk";

export const AI_MODEL = "claude-opus-5-5";

/**
 * "live" when a real Anthropic API key is configured on the server; otherwise "demo",
 * where SkillBridge builds a clearly-labelled sample analysis without calling the AI.
 * Placeholder keys (e.g. from .env.example) count as not configured.
 */
export function aiMode(): "live" | "demo" {
  if (process.env.SKILLBRIDGE_AI_MODE === "demo") return "demo";
  const key = process.env.ANTHROPIC_API_KEY?.trim();
  if (!key || /placeholder|replace|your[-_ ]?key|changeme|xxx/i.test(key)) return "demo";
  return "live";
}

let client: Anthropic | null = null;

/** Server-only Anthropic client. The key is read from the environment and never sent to the browser. */
export function anthropic(): Anthropic {
  client ??= new Anthropic({ timeout: 120_000, maxRetries: 2 });
  return client;
}

export class AiError extends Error {
  constructor(
    message: string,
    public readonly userMessage: string,
    public readonly status = 502,
  ) {
    super(message);
  }
}

/** Map SDK errors to messages that are safe and useful to show users. */
export function toAiError(error: unknown): AiError {
  if (error instanceof AiError) return error;
  if (error instanceof Anthropic.AuthenticationError || error instanceof Anthropic.PermissionDeniedError) {
    return new AiError(`AI auth failed: ${error.message}`, "The AI service isn't configured correctly. Please contact the SkillBridge team.", 503);
  }
  if (error instanceof Anthropic.RateLimitError) {
    return new AiError(`AI rate limited: ${error.message}`, "The AI service is busy right now. Please try again in a minute.", 503);
  }
  if (error instanceof Anthropic.APIConnectionTimeoutError) {
    return new AiError("AI request timed out", "The analysis took too long. Please try again.", 504);
  }
  if (error instanceof Anthropic.APIConnectionError) {
    return new AiError(`AI connection failed: ${error.message}`, "We couldn't reach the AI service. Please try again.", 503);
  }
  if (error instanceof Anthropic.APIError) {
    return new AiError(`AI API error ${error.status}: ${error.message}`, "The AI service had a problem. Please try again.", 502);
  }
  return new AiError(`Unexpected AI error: ${String(error)}`, "Something went wrong during the analysis. Please try again.", 500);
}
