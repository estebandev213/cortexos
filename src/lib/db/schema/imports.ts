import { pgTable, uuid, text, timestamp, check, index, customType } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { usersTable } from "./users";
import { subjectsTable } from "./subjects";

const tsvector = customType<{ data: string }>({
  dataType() {
    return "tsvector";
  },
});

export const importsTable = pgTable(
  "imports",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => usersTable.id, { onDelete: "cascade" }),
    subjectId: uuid("subject_id").references(() => subjectsTable.id, { onDelete: "set null" }),
    sourceType: text("source_type").notNull(),
    rawContent: text("raw_content"),
    fileName: text("file_name"),
    storagePath: text("storage_path"),
    status: text("status").notNull().default("pending"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
    searchVector: tsvector("search_vector"),
  },
  (table) => ({
    userIdIdx: index("imports_user_id_idx").on(table.userId),
    subjectIdIdx: index("imports_subject_id_idx").on(table.subjectId),
    statusIdx: index("imports_status_idx").on(table.status),
    userIdStatusIdx: index("imports_user_id_status_idx").on(table.userId, table.status),
    sourceTypeCheck: check(
      "imports_source_type_check",
      sql`${table.sourceType} IN ('pdf', 'text', 'url')`,
    ),
    statusCheck: check(
      "imports_status_check",
      sql`${table.status} IN ('pending', 'processing', 'completed', 'failed')`,
    ),
  }),
);

export type Import = typeof importsTable.$inferSelect;
export type NewImport = typeof importsTable.$inferInsert;
