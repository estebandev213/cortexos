"use server";

import { eq, and } from "drizzle-orm";
import { createClient } from "@/lib/auth/server";
import { db } from "@/lib/db";
import { importsTable, notesTable } from "@/lib/db/schema";
import { generateNotes } from "@/lib/ai/notes";

export async function generateNotesAction(
  importId: string,
): Promise<{ success: boolean; error?: string }> {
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
  if (importRow.status !== "completed") return { success: false, error: "Import not completed" };
  if (!importRow.rawContent) return { success: false, error: "No content to generate notes from" };

  try {
    const output = await generateNotes(importRow.rawContent);

    await db
      .insert(notesTable)
      .values({
        importId,
        userId: user.id,
        summary: output.summary,
        keyConceptsJson: output.keyConcepts,
        examplesJson: output.examples,
        mnemonicsJson: output.mnemonics,
        generatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: [notesTable.importId, notesTable.userId],
        set: {
          summary: output.summary,
          keyConceptsJson: output.keyConcepts,
          examplesJson: output.examples,
          mnemonicsJson: output.mnemonics,
          generatedAt: new Date(),
          updatedAt: new Date(),
        },
      });

    return { success: true };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error("[generateNotesAction]", message);
    return { success: false, error: message };
  }
}
