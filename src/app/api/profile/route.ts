import { NextResponse } from "next/server";
import { findProfile } from "@/lib/server/session";
import { profileView } from "@/lib/server/profile-view";

export async function GET() {
  const row = await findProfile();
  return NextResponse.json(await profileView(row ?? null));
}
