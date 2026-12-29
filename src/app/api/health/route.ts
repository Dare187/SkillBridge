import { NextResponse, connection } from "next/server";
import { sql } from "drizzle-orm";
import { getDb } from "@/lib/db";

/** Health check for the host: confirms the server runs and the database opens, is migrated and answers. */
export async function GET() {
  await connection(); // always run at request time, never at build time
  try {
    const db = await getDb();
    await db.execute(sql`select 1`);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("[health] database unavailable", error instanceof Error ? error.message : error);
    return NextResponse.json({ ok: false }, { status: 503 });
  }
}
