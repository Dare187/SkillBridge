import "server-only";
import { NextResponse } from "next/server";
import type { z } from "zod";

const MAX_BODY_BYTES = 100_000;

export function jsonError(status: number, message: string, issues?: Array<{ path: string; message: string }>) {
  return NextResponse.json({ error: { message, ...(issues ? { issues } : {}) } }, { status });
}

/** Parse and validate a JSON request body. Returns either the data or a ready-to-send error response. */
export async function readJson<T extends z.ZodType>(
  request: Request,
  schema: T,
): Promise<{ data: z.infer<T>; error?: never } | { data?: never; error: NextResponse }> {
  const text = await request.text();
  if (text.length > MAX_BODY_BYTES) return { error: jsonError(413, "That's too much text to save at once.") };

  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return { error: jsonError(400, "The request wasn't valid JSON.") };
  }

  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    const issues = parsed.error.issues.map((i) => ({ path: i.path.join("."), message: i.message }));
    return { error: jsonError(422, "Some answers need fixing before they can be saved.", issues) };
  }
  return { data: parsed.data };
}
