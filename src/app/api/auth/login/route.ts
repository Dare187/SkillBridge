import { NextResponse } from "next/server";
import { loginSchema } from "@/lib/auth/schema";
import { adoptGuestIfAccountEmpty, AuthError, publicUser, verifyLogin } from "@/lib/server/accounts";
import { jsonError, readJson } from "@/lib/server/http";
import { guestForAuth, signIn } from "@/lib/server/session";

/** Sign in with email and password. */
export async function POST(request: Request) {
  const { data, error } = await readJson(request, loginSchema);
  if (error) return error;
  try {
    const user = await verifyLogin(data.email, data.password);
    const result = await adoptGuestIfAccountEmpty(user, await guestForAuth());
    await signIn(user.id);
    return NextResponse.json({ user: publicUser(user), ...result });
  } catch (e) {
    if (e instanceof AuthError) return jsonError(e.status, e.message, [{ path: e.code, message: e.message }]);
    throw e;
  }
}
