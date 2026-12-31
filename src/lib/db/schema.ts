import { customType, integer, jsonb, pgTable, text, primaryKey } from "drizzle-orm/pg-core";

/** Raw file bytes. Uploads are kept in the database so the app needs no separate file storage. */
const bytea = customType<{ data: Buffer; driverData: Buffer | Uint8Array }>({
  dataType: () => "bytea",
  fromDriver: (value) => (Buffer.isBuffer(value) ? value : Buffer.from(value)),
});

/**
 * One row per anonymous visitor. User inputs and generated results are stored as
 * validated JSON so each stage can evolve its shape without a migration.
 */
export const profiles = pgTable("profiles", {
  id: text("id").primaryKey(),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
  experience: jsonb("experience"),
  preferenceAnswers: jsonb("preference_answers"),
  preferenceResult: jsonb("preference_result"),
  activities: jsonb("activities"),
  links: jsonb("links"),
  skillReview: jsonb("skill_review"),
  about: jsonb("about"),
  roadmapProgress: jsonb("roadmap_progress"),
  projectProof: jsonb("project_proof"),
  savedOpportunities: jsonb("saved_opportunities"),
  learning: jsonb("learning"),
});

export type ProfileRow = typeof profiles.$inferSelect;

/** Generated results (skills now; careers, roadmap and projects in later stages). Newest row per kind wins. */
export const analyses = pgTable("analyses", {
  id: text("id").primaryKey(),
  profileId: text("profile_id")
    .notNull()
    .references(() => profiles.id, { onDelete: "cascade" }),
  kind: text("kind").notNull(),
  mode: text("mode").notNull(),
  inputHash: text("input_hash").notNull(),
  data: jsonb("data").notNull(),
  createdAt: text("created_at").notNull(),
});

export type AnalysisRow = typeof analyses.$inferSelect;

/** Files a person uploaded (CV, portfolio). Bytes are stored in the row; text is extracted for analysis. */
export const uploads = pgTable("uploads", {
  id: text("id").primaryKey(),
  profileId: text("profile_id")
    .notNull()
    .references(() => profiles.id, { onDelete: "cascade" }),
  kind: text("kind").notNull(),
  originalName: text("original_name").notNull(),
  mimeType: text("mime_type").notNull(),
  sizeBytes: integer("size_bytes").notNull(),
  content: bytea("content").notNull(),
  extractedText: text("extracted_text"),
  createdAt: text("created_at").notNull(),
});

export type UploadRow = typeof uploads.$inferSelect;

export const connections = pgTable("connections", {
  id: text("id").primaryKey(),
  profileId: text("profile_id")
    .notNull()
    .references(() => profiles.id, { onDelete: "cascade" }),
  platform: text("platform").notNull(),
  externalId: text("external_id"),
  displayName: text("display_name"),
  profileUrl: text("profile_url"),
  scopes: text("scopes"),
  /** AES-256-GCM ciphertext; never returned to the browser. */
  accessTokenEnc: text("access_token_enc"),
  refreshTokenEnc: text("refresh_token_enc"),
  expiresAt: text("expires_at"),
  /** connected | needs_reconnect | error */
  status: text("status").notNull(),
  /** Normalised, minimal data used for skill discovery. */
  imported: jsonb("imported"),
  importedAt: text("imported_at"),
  lastError: text("last_error"),
  connectedAt: text("connected_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

export type ConnectionRow = typeof connections.$inferSelect;

export const oauthStates = pgTable("oauth_states", {
  stateHash: text("state_hash").primaryKey(),
  profileId: text("profile_id")
    .notNull()
    .references(() => profiles.id, { onDelete: "cascade" }),
  platform: text("platform").notNull(),
  codeVerifierEnc: text("code_verifier_enc").notNull(),
  createdAt: text("created_at").notNull(),
});

/** A sign-in account. The person's data stays on their profile; the account only says who may open it. */
export const users = pgTable("users", {
  id: text("id").primaryKey(),
  profileId: text("profile_id")
    .notNull()
    .unique()
    .references(() => profiles.id, { onDelete: "cascade" }),
  /** Lower-cased. */
  email: text("email").notNull().unique(),
  name: text("name"),
  /** scrypt hash; null for Google-only accounts. */
  passwordHash: text("password_hash"),
  googleSub: text("google_sub").unique(),
  failedLogins: integer("failed_logins").notNull().default(0),
  lockedUntil: text("locked_until"),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

export type UserRow = typeof users.$inferSelect;

/** Password reset links waiting to be used. Only a SHA-256 of each link's token is stored. */
export const passwordResets = pgTable("password_resets", {
  tokenHash: text("token_hash").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  createdAt: text("created_at").notNull(),
  expiresAt: text("expires_at").notNull(),
});

/** Skills people asked for that SkillBridge can't teach yet. One row per person and skill. */
export const skillRequests = pgTable(
  "skill_requests",
  {
    profileId: text("profile_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    /** Lower-cased with single spaces, so the same skill counts together. */
    skill: text("skill").notNull(),
    createdAt: text("created_at").notNull(),
  },
  (t) => [primaryKey({ columns: [t.profileId, t.skill] })],
);

/** Signed-in browsers. Only a SHA-256 of the cookie's random token is stored. */
export const authSessions = pgTable("auth_sessions", {
  tokenHash: text("token_hash").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  createdAt: text("created_at").notNull(),
  expiresAt: text("expires_at").notNull(),
});
