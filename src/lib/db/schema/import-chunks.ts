import { pgTable, uuid, text, integer, timestamp, index } from "drizzle-orm/pg-core";
import { vector } from "drizzle-orm/pg-core";
import { importsTable } from "./imports";
import { usersTable } from "./users";

export const importChunksTable = pgTable(
  "import_chunks",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    importId: uuid("import_id")
      .notNull()
      .references(() => importsTable.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => usersTable.id, { onDelete: "cascade" }),
    content: text("content").notNull(),
    chunkIndex: integer("chunk_index").notNull(),
    embedding: vector("embedding", { dimensions: 1024 }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    importIdIdx: index("import_chunks_import_id_idx").on(table.importId),
    userIdIdx: index("import_chunks_user_id_idx").on(table.userId),
    importChunkIdx: index("import_chunks_import_chunk_idx").on(table.importId, table.chunkIndex),
  }),
);

export type ImportChunk = typeof importChunksTable.$inferSelect;
export type NewImportChunk = typeof importChunksTable.$inferInsert;
