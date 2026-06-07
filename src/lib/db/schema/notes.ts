import { pgTable, uuid, text, jsonb, timestamp, uniqueIndex, index } from "drizzle-orm/pg-core";
import { usersTable } from "./users";
import { importsTable } from "./imports";

export const notesTable = pgTable(
  "notes",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    importId: uuid("import_id")
      .notNull()
      .references(() => importsTable.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => usersTable.id, { onDelete: "cascade" }),
    summary: text("summary").notNull(),
    keyConceptsJson: jsonb("key_concepts_json").notNull(),
    examplesJson: jsonb("examples_json").notNull(),
    mnemonicsJson: jsonb("mnemonics_json").notNull(),
    rawNotes: text("raw_notes"),
    generatedAt: timestamp("generated_at", { withTimezone: true }).notNull().defaultNow(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => ({
    importUserUnique: uniqueIndex("notes_import_user_unique").on(table.importId, table.userId),
    userIdIdx: index("notes_user_id_idx").on(table.userId),
    importIdIdx: index("notes_import_id_idx").on(table.importId),
  }),
);

export type Note = typeof notesTable.$inferSelect;
export type NewNote = typeof notesTable.$inferInsert;
