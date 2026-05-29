import {
  pgTable,
  uuid,
  text,
  integer,
  real,
  jsonb,
  timestamp,
  check,
  index,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { usersTable } from "./users";
import { conceptsTable } from "./concepts";

export const recallSessionsTable = pgTable(
  "recall_sessions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => usersTable.id, { onDelete: "cascade" }),
    conceptId: uuid("concept_id")
      .notNull()
      .references(() => conceptsTable.id, { onDelete: "cascade" }),
    questions: jsonb("questions").notNull(),
    answers: jsonb("answers"),
    score: real("score"),
    feedback: text("feedback"),
    durationSeconds: integer("duration_seconds"),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    userIdIdx: index("recall_sessions_user_id_idx").on(table.userId),
    conceptIdIdx: index("recall_sessions_concept_id_idx").on(table.conceptId),
    userIdCompletedAtIdx: index("recall_sessions_user_id_completed_at_idx").on(
      table.userId,
      table.completedAt,
    ),
    scoreCheck: check(
      "recall_sessions_score_check",
      sql`${table.score} IS NULL OR (${table.score} >= 0 AND ${table.score} <= 1)`,
    ),
    durationSecondsCheck: check(
      "recall_sessions_duration_seconds_check",
      sql`${table.durationSeconds} IS NULL OR ${table.durationSeconds} >= 0`,
    ),
  }),
);

export type RecallSession = typeof recallSessionsTable.$inferSelect;
export type NewRecallSession = typeof recallSessionsTable.$inferInsert;
