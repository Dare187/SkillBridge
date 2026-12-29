import { after, NextResponse } from "next/server";
import { forgotSchema } from "@/lib/auth/schema";
import { emailEnabled } from "@/lib/server/email";
import { jsonError, readJson } from "@/lib/server/http";
import { emailReset } from "@/lib/server/password-reset";

/** Ask for a reset link. The answer is the same whether or not the account exists, and so is the time it takes. */
export async function POST(request: Request) {
  const { data, error } = await readJson(request, forgotSchema);
  if (error) return error;
  if (!emailEnabled()) return jsonError(503, "Password reset by email isn't switched on yet. Please ask the SkillBridge team for help.");
  after(async () => {
    try {
      await emailReset(data.email);
    } catch (e) {
      // Never log the address or the link.
      console.error(`[auth:forgot] ${(e as { code?: string }).code ?? (e as Error).name}`);
    }
  });
  return NextResponse.json({ ok: true });
}
