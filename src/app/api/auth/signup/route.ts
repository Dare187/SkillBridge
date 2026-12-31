import { NextResponse } from "next/server";
import { signupSchema } from "@/lib/auth/schema";
import { AuthError, createAccount, publicUser } from "@/lib/server/accounts";
import { jsonError, readJson } from "@/lib/server/http";
import { guestForAuth, signIn } from "@/lib/server/session";

/** Create an account with email and password. Progress already made in this browser moves into it. */
export async function POST(request: Request) {
  const { data, error } = await readJson(request, signupSchema);
  if (error) return error;
  try {
    const guestProfileId = await guestForAuth();
    const user = await createAccount({ ...data, guestProfileId });
    await signIn(user.id);
    return NextResponse.json({ user: publicUser(user), keptProgress: user.profileId === guestProfileId });
  } catch (e) {
    if (e instanceof AuthError) return jsonError(e.status, e.message, [{ path: e.code, message: e.message }]);
    throw e;
  }
}
