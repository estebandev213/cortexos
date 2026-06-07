"use server";

import { eq, and } from "drizzle-orm";
import { createClient } from "@/lib/auth/server";
import { db } from "@/lib/db";
import { importsTable, importChunksTable } from "@/lib/db/schema";
import { chunkText } from "@/lib/ai/chunker";
import { embedText } from "@/lib/ai/embeddings";

async function embedBatch(texts: string[]): Promise<(number[] | null)[]> {
  const results: (number[] | null)[] = [];
  for (let i = 0; i < texts.length; i += 10) {
    const batch = texts.slice(i, i + 10);
    const embeddings = await Promise.all(
      batch.map((t) =>
        embedText(t).catch((err: unknown) => {
          console.error("EMBED ERROR:", err instanceof Error ? err.message : String(err));
          return null;
        }),
      ),
    );
    results.push(...embeddings);
  }
  return results;
}

export async function createChunksForImport(
  importId: string,
): Promise<{ success: boolean; chunkCount?: number; error?: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { success: false, error: "Unauthorized" };

  const [importRow] = await db
    .select()
    .from(importsTable)
    .where(and(eq(importsTable.id, importId), eq(importsTable.userId, user.id)));

  if (!importRow) return { success: false, error: "Import not found" };
  if (!importRow.rawContent) return { success: false, error: "No content to chunk" };

  try {
    const chunks = chunkText(importRow.rawContent);
    if (chunks.length === 0) return { success: true, chunkCount: 0 };

    const embeddings = await embedBatch(chunks);

    await db
      .insert(importChunksTable)
      .values(
        chunks.map((content, chunkIndex) => ({
          importId,
          userId: user.id,
          content,
          chunkIndex,
          embedding: embeddings[chunkIndex] ?? null,
        })),
      )
      .onConflictDoNothing();

    return { success: true, chunkCount: chunks.length };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error("[createChunksForImport]", message);
    return { success: false, error: message };
  }
}
