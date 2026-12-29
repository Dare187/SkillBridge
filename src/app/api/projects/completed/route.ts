import { NextResponse } from "next/server";
import { jsonError } from "@/lib/server/http";
import { completedProjects } from "@/lib/server/proof-service";
import { findProfile } from "@/lib/server/session";

/** Your finished projects with proof, for My Profile. Only your own; proof is self-reported. */
export async function GET() {
  const row = await findProfile();
  if (!row) return NextResponse.json({ projects: [] });
  try {
    return NextResponse.json({ projects: await completedProjects(row) });
  } catch (error) {
    console.error("[proof] completed", error);
    return jsonError(500, "We couldn't load your projects.");
  }
}
