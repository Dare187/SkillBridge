import "server-only";
import { count, desc, eq, max } from "drizzle-orm";
import { getDb, schema } from "@/lib/db";
import { MAX_REQUESTS } from "@/lib/learn/request";
import { currentUser } from "./session";

/** Save a request. Asking twice counts once. False when this person has reached the limit. */
export async function requestSkill(profileId: string, name: string): Promise<boolean> {
  const db = await getDb();
  const skill = name.toLowerCase();
  const mine = await db.select({ skill: schema.skillRequests.skill }).from(schema.skillRequests).where(eq(schema.skillRequests.profileId, profileId));
  if (mine.some((r) => r.skill === skill)) return true;
  if (mine.length >= MAX_REQUESTS) return false;
  await db.insert(schema.skillRequests).values({ profileId, skill, createdAt: new Date().toISOString() }).onConflictDoNothing();
  return true;
}

/** What people asked for, most wanted first. Counts only, never who asked. */
export async function requestedSkills() {
  const n = count();
  const db = await getDb();
  return db
    .select({ skill: schema.skillRequests.skill, people: n, last: max(schema.skillRequests.createdAt) })
    .from(schema.skillRequests)
    .groupBy(schema.skillRequests.skill)
    .orderBy(desc(n), schema.skillRequests.skill)
    .limit(200);
}

export const isOwnerEmail = (email: string) =>
  (process.env.OWNER_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean)
    .includes(email.toLowerCase());

/** Whether the signed-in account is one of the site's owners (OWNER_EMAILS). */
export async function isOwner() {
  const user = await currentUser();
  return !!user && isOwnerEmail(user.email);
}
