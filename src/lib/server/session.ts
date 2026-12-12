import "server-only";
import { randomUUID } from "node:crypto";
import { cookies } from "next/headers";
import { eq } from "drizzle-orm";
import { getDb, schema } from "@/lib/db";

const COOKIE = "sb_profile";
const ONE_YEAR = 60 * 60 * 24 * 365;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** The current visitor's profile, or null if they have none yet. Read-only: safe anywhere on the server. */
export async function findProfile() {
  const id = (await cookies()).get(COOKIE)?.value;
  if (!id || !UUID_RE.test(id)) return null;
  return await (await getDb()).query.profiles.findFirst({ where: eq(schema.profiles.id, id) }) ?? null;
}

/**
 * The current visitor's profile, creating it (and its httpOnly cookie) if needed.
 * Only call from Route Handlers or Server Functions, where cookies can be set.
 */
export async function getOrCreateProfile() {
  const existing = await findProfile();
  if (existing) return existing;

  const now = new Date().toISOString();
  const row = { id: randomUUID(), createdAt: now, updatedAt: now, experience: null, preferenceAnswers: null, preferenceResult: null, activities: null, links: null, skillReview: null, about: null, roadmapProgress: null, projectProof: null, savedOpportunities: null };
  await (await getDb()).insert(schema.profiles).values(row);

  (await cookies()).set(COOKIE, row.id, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: ONE_YEAR,
  });
  return row;
}

export async function updateProfile(id: string, values: Partial<Omit<typeof schema.profiles.$inferInsert, "id" | "createdAt">>) {
  await (await getDb())
    .update(schema.profiles)
    .set({ ...values, updatedAt: new Date().toISOString() })
    .where(eq(schema.profiles.id, id));
}
