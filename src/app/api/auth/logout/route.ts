import { NextResponse } from "next/server";
import { signOut } from "@/lib/server/session";

/** Sign out this browser. A plain form post, so it works without JavaScript. */
export async function POST(request: Request) {
  await signOut();
  return NextResponse.redirect(new URL("/", request.url), 303);
}
