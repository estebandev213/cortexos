"use server";

import { eq, and, count, gte, sql } from "drizzle-orm";
import { createClient } from "@/lib/auth/server";
import { db } from "@/lib/db";
import { importsTable, subjectsTable, usersTable } from "@/lib/db/schema";
import { canImport } from "@/lib/auth/permissions";

import { extractFromText, extractFromUrl, extractFromPdf } from "@/lib/import/extractors";
import { generateNotesAction } from "@/server/actions/notes";
import { createChunksForImport } from "@/server/actions/chunks";

export async function processImport(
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

  if (importRow.status !== "pending") {
    return { success: false, error: "Already processed" };
  }

  await db.update(importsTable).set({ status: "processing" }).where(eq(importsTable.id, importId));

  try {
    let extractedText: string;

    if (importRow.sourceType === "text") {
      extractedText = await extractFromText(importRow.rawContent ?? "");
    } else if (importRow.sourceType === "url") {
      extractedText = await extractFromUrl(importRow.rawContent ?? "");
    } else if (importRow.sourceType === "pdf") {
      if (!importRow.storagePath) throw new Error("No storage path for PDF import");

      const supabaseAdmin = await createClient();
      const { data: signedData, error: signedError } = await supabaseAdmin.storage
        .from("imports")
        .createSignedUrl(importRow.storagePath, 60);

      if (signedError || !signedData?.signedUrl) {
        throw new Error("Failed to generate signed URL for PDF");
      }

      const response = await fetch(signedData.signedUrl);
      if (!response.ok)
        throw new Error(`Failed to fetch PDF from storage: HTTP ${response.status}`);

      const blob = await response.blob();
      const file = new File([blob], importRow.fileName ?? "document.pdf", {
        type: "application/pdf",
      });

      extractedText = await extractFromPdf(file);
    } else {
      throw new Error(`Unknown source type: ${importRow.sourceType}`);
    }

    await db
      .update(importsTable)
      .set({ rawContent: extractedText, status: "completed" })
      .where(eq(importsTable.id, importId));

    void generateNotesAction(importId).catch((err) =>
      console.error("[processImport] notes generation failed", err),
    );

    void createChunksForImport(importId).catch((err) =>
      console.error("[processImport] chunk creation failed", err),
    );

    return { success: true };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);

    await db.update(importsTable).set({ status: "failed" }).where(eq(importsTable.id, importId));

    return { success: false, error: message };
  }
}

export async function uploadAndCreateImport(
  formData: FormData,
): Promise<{ success: boolean; importId?: string; error?: string; limitReached?: boolean }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { success: false, error: "Unauthorized" };

  const [userRow] = await db
    .select({ subscriptionTier: usersTable.subscriptionTier })
    .from(usersTable)
    .where(eq(usersTable.id, user.id))
    .limit(1);

  const tier = (userRow?.subscriptionTier ?? "free") as "free" | "pro";

  const countResult = await db
    .select({ value: count() })
    .from(importsTable)
    .where(
      and(
        eq(importsTable.userId, user.id),
        gte(importsTable.createdAt, sql`date_trunc('month', now())`),
      ),
    );
  const importsThisMonth = countResult[0]?.value ?? 0;

  if (!canImport(tier, importsThisMonth)) {
    return {
      success: false,
      error: "Monthly import limit reached. Upgrade to Pro for unlimited imports.",
      limitReached: true,
    };
  }

  const sourceType = String(formData.get("sourceType") ?? "");
  const rawSubjectId = formData.get("subjectId") as string | null;
  const newSubjectName = formData.get("newSubjectName") as string | null;

  let subjectId: string | null = rawSubjectId || null;

  if (!subjectId && newSubjectName?.trim()) {
    const [created] = await db
      .insert(subjectsTable)
      .values({ userId: user.id, title: newSubjectName.trim() })
      .returning({ id: subjectsTable.id });
    subjectId = created?.id ?? null;
  }

  try {
    if (sourceType === "pdf") {
      const file = formData.get("file") as File | null;
      if (!file || file.size === 0) return { success: false, error: "No file provided" };

      const tempId = crypto.randomUUID();
      const storagePath = `${user.id}/${tempId}.pdf`;

      const { error: uploadError } = await supabase.storage
        .from("imports")
        .upload(storagePath, file, { upsert: false });
      if (uploadError) throw new Error(`Failed to upload file: ${uploadError.message}`);

      const [importRow] = await db
        .insert(importsTable)
        .values({
          userId: user.id,
          subjectId: subjectId || null,
          sourceType: "pdf",
          fileName: file.name,
          storagePath,
          status: "pending",
        })
        .returning({ id: importsTable.id });

      return { success: true, importId: importRow!.id };
    } else if (sourceType === "text" || sourceType === "url") {
      const rawContent = String(formData.get("rawContent") ?? "");

      const [importRow] = await db
        .insert(importsTable)
        .values({
          userId: user.id,
          subjectId: subjectId || null,
          sourceType: sourceType as "text" | "url",
          rawContent,
          status: "pending",
        })
        .returning({ id: importsTable.id });

      return { success: true, importId: importRow!.id };
    } else {
      return { success: false, error: "Invalid source type" };
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return { success: false, error: message };
  }
}
