"use server";

import { eq, and } from "drizzle-orm";
import { createClient } from "@/lib/auth/server";
import { db } from "@/lib/db";
import { importsTable, subjectsTable } from "@/lib/db/schema";
import { answerFromContent, findRelevantChunks } from "@/lib/ai/rag";

export interface SubjectOption {
  id: string;
  title: string;
}

export async function getSubjectsForChat(): Promise<SubjectOption[]> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return [];

  return db
    .select({ id: subjectsTable.id, title: subjectsTable.title })
    .from(subjectsTable)
    .where(eq(subjectsTable.userId, user.id))
    .orderBy(subjectsTable.title);
}

type Confidence = "high" | "medium" | "low";

interface AskQuestionResult {
  success: boolean;
  answer?: string;
  confidence?: Confidence;
  error?: string;
}

export async function askQuestion(params: {
  question: string;
  subjectId?: string;
  importId?: string;
}): Promise<AskQuestionResult> {
  const { question, subjectId, importId } = params;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { success: false, error: "Unauthorized" };

  if (!question.trim()) return { success: false, error: "Question is required" };

  try {
    let subjectContext = "your uploaded material";
    let chunks: string[] = [];

    if (importId) {
      const [importRow] = await db
        .select({ fileName: importsTable.fileName })
        .from(importsTable)
        .where(and(eq(importsTable.id, importId), eq(importsTable.userId, user.id)));

      if (!importRow) return { success: false, error: "Import not found" };

      subjectContext = importRow.fileName ?? "your document";

      chunks = await findRelevantChunks({ query: question, userId: user.id, importId });
    } else if (subjectId) {
      const [subject] = await db
        .select({ title: subjectsTable.title })
        .from(subjectsTable)
        .where(and(eq(subjectsTable.id, subjectId), eq(subjectsTable.userId, user.id)));

      if (!subject) return { success: false, error: "Subject not found" };

      subjectContext = subject.title;

      chunks = await findRelevantChunks({ query: question, userId: user.id, subjectId });
    } else {
      return { success: false, error: "Either subjectId or importId is required" };
    }

    if (chunks.length === 0) {
      return {
        success: false,
        error: "No content chunks found. Try re-processing your import.",
      };
    }

    const result = await answerFromContent({ question, chunks, subjectContext });

    return { success: true, answer: result.answer, confidence: result.confidence };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error("[askQuestion]", message);
    return { success: false, error: "Failed to answer question" };
  }
}
