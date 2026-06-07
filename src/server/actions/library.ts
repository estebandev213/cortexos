"use server";

import { eq, and, desc, sql, count } from "drizzle-orm";
import { createClient } from "@/lib/auth/server";
import { db } from "@/lib/db";
import {
  importsTable,
  subjectsTable,
  notesTable,
  importChunksTable,
  roadmapsTable,
} from "@/lib/db/schema";

export type ImportWithSubject = {
  id: string;
  sourceType: string;
  fileName: string | null;
  rawContent: string | null;
  status: string;
  createdAt: Date;
  subjectId: string | null;
  subjectTitle: string | null;
  roadmapId: string | null;
};

export type ImportWithDetails = ImportWithSubject & {
  chunkCount: number;
  note: {
    id: string;
    summary: string;
  } | null;
};

export async function searchImports(
  query: string,
  filters?: { subjectId?: string; sourceType?: "pdf" | "text" | "url" },
): Promise<{ success: boolean; data?: ImportWithSubject[]; error?: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { success: false, error: "Unauthorized" };

  try {
    const baseQuery = db
      .select({
        id: importsTable.id,
        sourceType: importsTable.sourceType,
        fileName: importsTable.fileName,
        rawContent: importsTable.rawContent,
        status: importsTable.status,
        createdAt: importsTable.createdAt,
        subjectId: importsTable.subjectId,
        subjectTitle: subjectsTable.title,
        roadmapId: roadmapsTable.id,
      })
      .from(importsTable)
      .leftJoin(subjectsTable, eq(importsTable.subjectId, subjectsTable.id))
      .leftJoin(roadmapsTable, eq(roadmapsTable.importId, importsTable.id))
      .where(
        and(
          eq(importsTable.userId, user.id),
          filters?.subjectId ? eq(importsTable.subjectId, filters.subjectId) : undefined,
          filters?.sourceType ? eq(importsTable.sourceType, filters.sourceType) : undefined,
          query.trim()
            ? sql`${importsTable.searchVector} @@ plainto_tsquery('english', ${query.trim()})`
            : undefined,
        ),
      )
      .orderBy(desc(importsTable.createdAt))
      .limit(50);

    const rows = await baseQuery;

    return {
      success: true,
      data: rows.map((r) => ({
        id: r.id,
        sourceType: r.sourceType,
        fileName: r.fileName,
        rawContent: r.rawContent,
        status: r.status,
        createdAt: r.createdAt,
        subjectId: r.subjectId ?? null,
        subjectTitle: r.subjectTitle ?? null,
        roadmapId: r.roadmapId ?? null,
      })),
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error("[searchImports]", message);
    return { success: false, error: message };
  }
}

export async function deleteImport(
  importId: string,
): Promise<{ success: boolean; error?: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { success: false, error: "Unauthorized" };

  try {
    const deleted = await db
      .delete(importsTable)
      .where(and(eq(importsTable.id, importId), eq(importsTable.userId, user.id)))
      .returning({ id: importsTable.id });

    if (deleted.length === 0) return { success: false, error: "Import not found" };

    return { success: true };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error("[deleteImport]", message);
    return { success: false, error: message };
  }
}

export async function getImportWithDetails(
  importId: string,
): Promise<{ success: boolean; data?: ImportWithDetails; error?: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { success: false, error: "Unauthorized" };

  try {
    const [importRow] = await db
      .select({
        id: importsTable.id,
        sourceType: importsTable.sourceType,
        fileName: importsTable.fileName,
        rawContent: importsTable.rawContent,
        status: importsTable.status,
        createdAt: importsTable.createdAt,
        subjectId: importsTable.subjectId,
        subjectTitle: subjectsTable.title,
        roadmapId: roadmapsTable.id,
      })
      .from(importsTable)
      .leftJoin(subjectsTable, eq(importsTable.subjectId, subjectsTable.id))
      .leftJoin(roadmapsTable, eq(roadmapsTable.importId, importsTable.id))
      .where(and(eq(importsTable.id, importId), eq(importsTable.userId, user.id)));

    if (!importRow) return { success: false, error: "Import not found" };

    const [chunkCountRow] = await db
      .select({ value: count() })
      .from(importChunksTable)
      .where(eq(importChunksTable.importId, importId));

    const [noteRow] = await db
      .select({ id: notesTable.id, summary: notesTable.summary })
      .from(notesTable)
      .where(and(eq(notesTable.importId, importId), eq(notesTable.userId, user.id)));

    return {
      success: true,
      data: {
        id: importRow.id,
        sourceType: importRow.sourceType,
        fileName: importRow.fileName,
        rawContent: importRow.rawContent,
        status: importRow.status,
        createdAt: importRow.createdAt,
        subjectId: importRow.subjectId ?? null,
        subjectTitle: importRow.subjectTitle ?? null,
        roadmapId: importRow.roadmapId ?? null,
        chunkCount: chunkCountRow?.value ?? 0,
        note: noteRow ?? null,
      },
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error("[getImportWithDetails]", message);
    return { success: false, error: message };
  }
}
