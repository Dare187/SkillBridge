import { timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { decodePending, finishGoogleSignIn } from "@/lib/auth/google";
import { baseUrl } from "@/lib/integrations/registry";
import { adoptGuestIfAccountEmpty, AuthError, signInWithGoogle } from "@/lib/server/accounts";
import { guestForAuth, signIn } from "@/lib/server/session";

const same = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

/** Google sends the person back here. Every outcome redirects to a fixed SkillBridge page. */
export async function GET(request: Request) {
  const site = baseUrl() ?? new URL(request.url).origin;
  const back = (error: string) => NextResponse.redirect(new URL(`/login?error=${error}`, site), 303);

  const jar = await cookies();
  const pending = decodePending(jar.get("sb_google")?.value);
  jar.delete({ name: "sb_google", path: "/api/auth/google" });

  const params = new URL(request.url).searchParams;
  const state = params.get("state") ?? "";
  const code = params.get("code");
  if (!pending || !same(state, pending.state)) return back("google_expired");
  if (params.get("error") || !code) return back("google_cancelled");

  try {
    const identity = await finishGoogleSignIn(code, pending.verifier);
    const guest = await guestForAuth();
    const { user, created } = await signInWithGoogle({ ...identity, guestProfileId: guest });
    if (!created) await adoptGuestIfAccountEmpty(user, guest);
    await signIn(user.id);
    return NextResponse.redirect(new URL(pending.next, site), 303);
  } catch (e) {
    if (e instanceof AuthError) return back(e.code);
    console.warn(`[auth:google] ${(e as Error).message.slice(0, 120)}`);
    return back("google_failed");
  }
}
