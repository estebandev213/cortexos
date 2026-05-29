import { pgTable, uuid, text, integer, timestamp, check, index } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { usersTable } from "./users";
import { subjectsTable } from "./subjects";
import { importsTable } from "./imports";

export const roadmapsTable = pgTable(
  "roadmaps",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => usersTable.id, { onDelete: "cascade" }),
    subjectId: uuid("subject_id")
      .notNull()
      .references(() => subjectsTable.id, { onDelete: "cascade" }),
    importId: uuid("import_id").references(() => importsTable.id, { onDelete: "set null" }),
    title: text("title").notNull(),
    status: text("status").notNull().default("active"),
    estimatedWeeks: integer("estimated_weeks"),
    generatedAt: timestamp("generated_at", { withTimezone: true }).notNull().defaultNow(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => ({
    userIdIdx: index("roadmaps_user_id_idx").on(table.userId),
    subjectIdIdx: index("roadmaps_subject_id_idx").on(table.subjectId),
    statusIdx: index("roadmaps_status_idx").on(table.status),
    statusCheck: check(
      "roadmaps_status_check",
      sql`${table.status} IN ('active', 'completed', 'paused', 'archived')`,
    ),
    estimatedWeeksCheck: check(
      "roadmaps_estimated_weeks_check",
      sql`${table.estimatedWeeks} IS NULL OR (${table.estimatedWeeks} > 0 AND ${table.estimatedWeeks} <= 52)`,
    ),
  }),
);

export type Roadmap = typeof roadmapsTable.$inferSelect;
export type NewRoadmap = typeof roadmapsTable.$inferInsert;
