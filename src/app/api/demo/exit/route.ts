import { NextResponse } from "next/server";
import { exitDemoProfile } from "@/lib/server/session";

export async function POST(request: Request) {
  await exitDemoProfile();
  return NextResponse.redirect(new URL("/", request.url), 303);
}
