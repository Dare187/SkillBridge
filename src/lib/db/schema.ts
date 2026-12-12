import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

/**
 * One row per anonymous visitor. User inputs and generated results are stored as
 * validated JSON so each stage can evolve its shape without a migration.
 */
export const profiles = sqliteTable("profiles", {
  id: text("id").primaryKey(),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
  experience: text("experience", { mode: "json" }),
  preferenceAnswers: text("preference_answers", { mode: "json" }),
  preferenceResult: text("preference_result", { mode: "json" }),
  activities: text("activities", { mode: "json" }),
  links: text("links", { mode: "json" }),
  skillReview: text("skill_review", { mode: "json" }),
  about: text("about", { mode: "json" }),
});

export type ProfileRow = typeof profiles.$inferSelect;

/** Generated results (skills now; careers, roadmap and projects in later stages). Newest row per kind wins. */
export const analyses = sqliteTable("analyses", {
  id: text("id").primaryKey(),
  profileId: text("profile_id")
    .notNull()
    .references(() => profiles.id, { onDelete: "cascade" }),
  kind: text("kind").notNull(),
  mode: text("mode").notNull(),
  inputHash: text("input_hash").notNull(),
  data: text("data", { mode: "json" }).notNull(),
  createdAt: text("created_at").notNull(),
});

export type AnalysisRow = typeof analyses.$inferSelect;

/** Files a person uploaded (CV, portfolio). Bytes live on disk; text is extracted for analysis. */
export const uploads = sqliteTable("uploads", {
  id: text("id").primaryKey(),
  profileId: text("profile_id")
    .notNull()
    .references(() => profiles.id, { onDelete: "cascade" }),
  kind: text("kind").notNull(),
  originalName: text("original_name").notNull(),
  mimeType: text("mime_type").notNull(),
  sizeBytes: integer("size_bytes").notNull(),
  storagePath: text("storage_path").notNull(),
  extractedText: text("extracted_text"),
  createdAt: text("created_at").notNull(),
});

export type UploadRow = typeof uploads.$inferSelect;

export const connections = sqliteTable("connections", {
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
  imported: text("imported", { mode: "json" }),
  importedAt: text("imported_at"),
  lastError: text("last_error"),
  connectedAt: text("connected_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

export type ConnectionRow = typeof connections.$inferSelect;

export const oauthStates = sqliteTable("oauth_states", {
  stateHash: text("state_hash").primaryKey(),
  profileId: text("profile_id")
    .notNull()
    .references(() => profiles.id, { onDelete: "cascade" }),
  platform: text("platform").notNull(),
  codeVerifierEnc: text("code_verifier_enc").notNull(),
  createdAt: text("created_at").notNull(),
});
