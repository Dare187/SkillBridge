import { NextResponse } from "next/server";
import { opportunitiesFor } from "@/lib/server/opportunities-service";
import { findProfile } from "@/lib/server/session";

/** Opportunities matched to the person. `sample` is true while any listing shown is sample data. */
export async function GET() {
  return NextResponse.json(await opportunitiesFor(await findProfile()));
}
