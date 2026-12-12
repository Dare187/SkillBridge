import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { encodePending, googleSignInEnabled, startGoogleSignIn } from "@/lib/auth/google";
import { safeNext } from "@/lib/auth/schema";
import { baseUrl } from "@/lib/integrations/registry";

/** Leave for Google's account chooser. */
export async function GET(request: Request) {
  const next = safeNext(new URL(request.url).searchParams.get("next"));
  if (!googleSignInEnabled()) return NextResponse.redirect(new URL("/login?error=google_unavailable", baseUrl() ?? request.url), 303);
  const { url, pending } = startGoogleSignIn(next);
  (await cookies()).set("sb_google", encodePending(pending), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/api/auth/google",
    maxAge: 600,
  });
  return NextResponse.redirect(url, 303);
}
