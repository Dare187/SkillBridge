import { NextResponse } from "next/server";
import { opportunitiesFor } from "@/lib/server/opportunities-service";
import { findProfile } from "@/lib/server/session";

/** Sample opportunities matched to the person. Every listing is sample data. */
export async function GET() {
  return NextResponse.json({ ...(await opportunitiesFor(await findProfile())), sample: true });
}
