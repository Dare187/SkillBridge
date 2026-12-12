import { NextResponse } from "next/server";
import { googleSignInEnabled } from "@/lib/auth/google";
import { publicUser } from "@/lib/server/accounts";
import { currentUser } from "@/lib/server/session";

/** Who is signed in (if anyone), and which sign-in methods this server offers. */
export async function GET() {
  const user = await currentUser();
  return NextResponse.json({ user: user ? publicUser(user) : null, googleEnabled: googleSignInEnabled() });
}
