import {
  pgTable,
  uuid,
  text,
  integer,
  real,
  timestamp,
  check,
  uniqueIndex,
  index,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { usersTable } from "./users";
import { conceptsTable } from "./concepts";

export const knowledgeStatesTable = pgTable(
  "knowledge_states",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => usersTable.id, { onDelete: "cascade" }),
    conceptId: uuid("concept_id")
      .notNull()
      .references(() => conceptsTable.id, { onDelete: "cascade" }),
    exposureCount: integer("exposure_count").notNull().default(0),
    lastRecallScore: real("last_recall_score"),
    masteryLevel: text("mastery_level").notNull().default("unseen"),
    nextReviewAt: timestamp("next_review_at", { withTimezone: true }),
    lastReviewedAt: timestamp("last_reviewed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => ({
    userIdIdx: index("knowledge_states_user_id_idx").on(table.userId),
    conceptIdIdx: index("knowledge_states_concept_id_idx").on(table.conceptId),
    userIdNextReviewAtIdx: index("knowledge_states_user_id_next_review_at_idx").on(
      table.userId,
      table.nextReviewAt,
    ),
    masteryLevelIdx: index("knowledge_states_mastery_level_idx").on(table.masteryLevel),
    userIdConceptIdUnique: uniqueIndex("knowledge_states_user_id_concept_id_unique").on(
      table.userId,
      table.conceptId,
    ),
    exposureCountCheck: check(
      "knowledge_states_exposure_count_check",
      sql`${table.exposureCount} >= 0`,
    ),
    lastRecallScoreCheck: check(
      "knowledge_states_last_recall_score_check",
      sql`${table.lastRecallScore} IS NULL OR (${table.lastRecallScore} >= 0 AND ${table.lastRecallScore} <= 1)`,
    ),
    masteryLevelCheck: check(
      "knowledge_states_mastery_level_check",
      sql`${table.masteryLevel} IN ('unseen', 'learning', 'reviewing', 'mastered')`,
    ),
  }),
);

export type KnowledgeState = typeof knowledgeStatesTable.$inferSelect;
export type NewKnowledgeState = typeof knowledgeStatesTable.$inferInsert;
