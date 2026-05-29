import {
  pgTable,
  uuid,
  text,
  integer,
  timestamp,
  check,
  uniqueIndex,
  index,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { roadmapsTable } from "./roadmaps";
import { subjectsTable } from "./subjects";

export const conceptsTable = pgTable(
  "concepts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    roadmapId: uuid("roadmap_id")
      .notNull()
      .references(() => roadmapsTable.id, { onDelete: "cascade" }),
    subjectId: uuid("subject_id")
      .notNull()
      .references(() => subjectsTable.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    explanation: text("explanation"),
    orderIndex: integer("order_index").notNull(),
    estimatedMinutes: integer("estimated_minutes"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => ({
    roadmapIdIdx: index("concepts_roadmap_id_idx").on(table.roadmapId),
    subjectIdIdx: index("concepts_subject_id_idx").on(table.subjectId),
    roadmapIdOrderIndexIdx: index("concepts_roadmap_id_order_index_idx").on(
      table.roadmapId,
      table.orderIndex,
    ),
    roadmapIdOrderIndexUnique: uniqueIndex("concepts_roadmap_id_order_index_unique").on(
      table.roadmapId,
      table.orderIndex,
    ),
    orderIndexCheck: check("concepts_order_index_check", sql`${table.orderIndex} >= 0`),
    estimatedMinutesCheck: check(
      "concepts_estimated_minutes_check",
      sql`${table.estimatedMinutes} IS NULL OR ${table.estimatedMinutes} > 0`,
    ),
  }),
);

export type Concept = typeof conceptsTable.$inferSelect;
export type NewConcept = typeof conceptsTable.$inferInsert;
