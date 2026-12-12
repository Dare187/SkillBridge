import { NextResponse, connection } from "next/server";
import { getDb } from "@/lib/db";

/** Health check for the host: confirms the server runs and the database opens (and is migrated). */
export async function GET() {
  await connection(); // always run at request time, never at build time
  try {
    getDb();
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false }, { status: 503 });
  }
}
