import { NextResponse } from "next/server";
import { resetSchema } from "@/lib/auth/schema";
import { jsonError, readJson } from "@/lib/server/http";
import { resetPassword } from "@/lib/server/password-reset";

/** Choose a new password with the token from a reset link. */
export async function POST(request: Request) {
  const { data, error } = await readJson(request, resetSchema);
  if (error) return error;
  if (!(await resetPassword(data.token, data.password))) return jsonError(400, "This link has expired or was already used. Ask for a new one.");
  return NextResponse.json({ ok: true });
}
