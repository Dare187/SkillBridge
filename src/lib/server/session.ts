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

const PREV = "sb_prev_profile";
const DEMO_FLAG = "sb_demo";

/**
 * Switch this browser into a fresh fictional demo profile (Tunde). The visitor's own profile id is kept
 * in an httpOnly cookie so leaving the demo restores it untouched.
 */
export async function startDemoProfile(values: Partial<Omit<typeof schema.profiles.$inferInsert, "id" | "createdAt" | "updatedAt">>) {
  const jar = await cookies();
  const current = jar.get(COOKIE)?.value;
  const inDemo = jar.get(DEMO_FLAG)?.value === "1";
  const db = await getDb();

  // Restarting the demo replaces the old demo profile rather than stacking them.
  if (inDemo && current && UUID_RE.test(current)) {
    const old = await db.query.profiles.findFirst({ where: eq(schema.profiles.id, current) });
    if (old && (old.about as { demo?: boolean } | null)?.demo === true) await db.delete(schema.profiles).where(eq(schema.profiles.id, current));
  }

  const now = new Date().toISOString();
  const row = { id: randomUUID(), createdAt: now, updatedAt: now, experience: null, preferenceAnswers: null, preferenceResult: null, activities: null, links: null, skillReview: null, about: null, roadmapProgress: null, projectProof: null, savedOpportunities: null, ...values };
  await db.insert(schema.profiles).values(row);

  const secure = process.env.NODE_ENV === "production";
  if (!inDemo && current && UUID_RE.test(current)) jar.set(PREV, current, { httpOnly: true, sameSite: "lax", secure, path: "/", maxAge: ONE_YEAR });
  jar.set(COOKIE, row.id, { httpOnly: true, sameSite: "lax", secure, path: "/", maxAge: ONE_YEAR });
  // Readable on purpose: it only says "show the demo banner" and carries no identity.
  jar.set(DEMO_FLAG, "1", { httpOnly: false, sameSite: "lax", secure, path: "/", maxAge: 60 * 60 * 24 * 7 });
  return row;
}

/** Leave the demo: delete the fictional profile and give the visitor their own profile back (if they had one). */
export async function exitDemoProfile() {
  const jar = await cookies();
  if (jar.get(DEMO_FLAG)?.value !== "1") return;
  const current = jar.get(COOKIE)?.value;
  if (current && UUID_RE.test(current)) {
    const db = await getDb();
    const row = await db.query.profiles.findFirst({ where: eq(schema.profiles.id, current) });
    // Only ever delete a profile that is marked as the demo.
    if (row && (row.about as { demo?: boolean } | null)?.demo === true) await db.delete(schema.profiles).where(eq(schema.profiles.id, current));
  }
  const prev = jar.get(PREV)?.value;
  const secure = process.env.NODE_ENV === "production";
  if (prev && UUID_RE.test(prev)) jar.set(COOKIE, prev, { httpOnly: true, sameSite: "lax", secure, path: "/", maxAge: ONE_YEAR });
  else jar.delete(COOKIE);
  jar.delete(PREV);
  jar.delete(DEMO_FLAG);
}

/** Permanently delete the visitor's own profile and everything attached to it (analyses, uploads, connections). */
export async function deleteOwnProfile(id: string) {
  await (await getDb()).delete(schema.profiles).where(eq(schema.profiles.id, id));
  const jar = await cookies();
  jar.delete(COOKIE);
  jar.delete(PREV);
  jar.delete(DEMO_FLAG);
}
