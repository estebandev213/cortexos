"use server";

import { eq, and, asc, lte, inArray, sql } from "drizzle-orm";
import { createClient } from "@/lib/auth/server";
import { db } from "@/lib/db";
import {
  conceptsTable,
  roadmapsTable,
  recallSessionsTable,
  knowledgeStatesTable,
  type Concept,
  type KnowledgeState,
} from "@/lib/db/schema";
import { calculateNextReview } from "@/domain/services/sm2";
import { generateActivities, evaluateActivities } from "@/lib/ai/recall";
import type { Activity, Difficulty } from "@/lib/ai/recall";

export async function getConceptDetail(conceptId: string): Promise<{
  concept: Concept;
  knowledgeState: KnowledgeState | null;
} | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const [row] = await db
    .select({ concept: conceptsTable })
    .from(conceptsTable)
    .innerJoin(roadmapsTable, eq(conceptsTable.roadmapId, roadmapsTable.id))
    .where(and(eq(conceptsTable.id, conceptId), eq(roadmapsTable.userId, user.id)));

  if (!row) return null;

  const [knowledgeState] = await db
    .select()
    .from(knowledgeStatesTable)
    .where(
      and(eq(knowledgeStatesTable.userId, user.id), eq(knowledgeStatesTable.conceptId, conceptId)),
    );

  return { concept: row.concept, knowledgeState: knowledgeState ?? null };
}

export async function startRecallSession(
  conceptId: string,
  difficulty: Difficulty = "medium",
): Promise<{
  success: boolean;
  sessionId?: string;
  activities?: Activity[];
  error?: string;
}> {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) return { success: false, error: "Unauthorized" };

    const [row] = await db
      .select({ concept: conceptsTable })
      .from(conceptsTable)
      .innerJoin(roadmapsTable, eq(conceptsTable.roadmapId, roadmapsTable.id))
      .where(and(eq(conceptsTable.id, conceptId), eq(roadmapsTable.userId, user.id)));

    if (!row) return { success: false, error: "Concept not found" };

    const { concept } = row;
    const generated = await generateActivities({
      conceptTitle: concept.title,
      explanation: concept.explanation ?? "",
      difficulty,
    });

    if (generated.activities.length === 0) {
      return { success: false, error: "Failed to generate activities" };
    }

    const [session] = await db
      .insert(recallSessionsTable)
      .values({
        userId: user.id,
        conceptId,
        questions: { difficulty, activities: generated.activities },
      })
      .returning({ id: recallSessionsTable.id });

    return { success: true, sessionId: session!.id, activities: generated.activities };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return { success: false, error: message };
  }
}

export async function submitRecallSession(
  sessionId: string,
  answers: Record<string, string>,
): Promise<{
  success: boolean;
  score?: number;
  feedback?: string;
  questionFeedback?: { id: string; correct: boolean; explanation: string }[];
  nextReviewAt?: Date;
  masteryLevel?: string;
  error?: string;
}> {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) return { success: false, error: "Unauthorized" };

    const [session] = await db
      .select()
      .from(recallSessionsTable)
      .where(and(eq(recallSessionsTable.id, sessionId), eq(recallSessionsTable.userId, user.id)));

    if (!session) return { success: false, error: "Session not found" };
    if (session.completedAt !== null) return { success: false, error: "Session already completed" };

    const [conceptRow] = await db
      .select()
      .from(conceptsTable)
      .where(eq(conceptsTable.id, session.conceptId));

    if (!conceptRow) return { success: false, error: "Concept not found" };

    const stored = session.questions as { difficulty: string; activities: Activity[] };
    const evaluation = evaluateActivities({
      activities: stored.activities,
      answers,
    });

    const durationSeconds = Math.round((Date.now() - session.createdAt.getTime()) / 1000);

    await db
      .update(recallSessionsTable)
      .set({
        answers,
        score: evaluation.score,
        feedback: evaluation.feedback,
        completedAt: new Date(),
        durationSeconds,
      })
      .where(eq(recallSessionsTable.id, sessionId));

    const [existingState] = await db
      .select()
      .from(knowledgeStatesTable)
      .where(
        and(
          eq(knowledgeStatesTable.userId, user.id),
          eq(knowledgeStatesTable.conceptId, session.conceptId),
        ),
      );

    const interval =
      existingState?.nextReviewAt && existingState?.lastReviewedAt
        ? Math.max(
            1,
            Math.round(
              (existingState.nextReviewAt.getTime() - existingState.lastReviewedAt.getTime()) /
                86_400_000,
            ),
          )
        : 1;

    const sm2Result = calculateNextReview({
      easinessFactor: 2.5,
      interval,
      repetitions: existingState?.exposureCount ?? 0,
      score: evaluation.score,
    });

    await db
      .insert(knowledgeStatesTable)
      .values({
        userId: user.id,
        conceptId: session.conceptId,
        exposureCount: 1,
        lastRecallScore: evaluation.score,
        masteryLevel: sm2Result.masteryLevel,
        nextReviewAt: sm2Result.nextReviewAt,
        lastReviewedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: [knowledgeStatesTable.userId, knowledgeStatesTable.conceptId],
        set: {
          exposureCount: sql`${knowledgeStatesTable.exposureCount} + 1`,
          lastRecallScore: evaluation.score,
          masteryLevel: sm2Result.masteryLevel,
          nextReviewAt: sm2Result.nextReviewAt,
          lastReviewedAt: new Date(),
          updatedAt: new Date(),
        },
      });

    return {
      success: true,
      score: evaluation.score,
      feedback: evaluation.feedback,
      questionFeedback: evaluation.questionFeedback,
      nextReviewAt: sm2Result.nextReviewAt,
      masteryLevel: sm2Result.masteryLevel,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return { success: false, error: message };
  }
}

export async function getReviewQueue(): Promise<Concept[]> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return [];

  const rows = await db
    .select({ concept: conceptsTable })
    .from(knowledgeStatesTable)
    .innerJoin(conceptsTable, eq(knowledgeStatesTable.conceptId, conceptsTable.id))
    .where(
      and(
        eq(knowledgeStatesTable.userId, user.id),
        lte(knowledgeStatesTable.nextReviewAt, sql`now() + interval '2 days'`),
      ),
    )
    .orderBy(asc(knowledgeStatesTable.nextReviewAt))
    .limit(20);

  return rows.map((r) => r.concept);
}

export async function getKnowledgeStatesForConcepts(
  conceptIds: string[],
): Promise<KnowledgeState[]> {
  if (conceptIds.length === 0) return [];

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return [];

  return db
    .select()
    .from(knowledgeStatesTable)
    .where(
      and(
        eq(knowledgeStatesTable.userId, user.id),
        inArray(knowledgeStatesTable.conceptId, conceptIds),
      ),
    );
}
