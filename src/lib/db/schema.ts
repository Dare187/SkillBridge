import { sqliteTable, text } from "drizzle-orm/sqlite-core";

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
