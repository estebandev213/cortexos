"use server";

import { eq, and, asc, desc } from "drizzle-orm";
import { generateText } from "ai";
import { createClient } from "@/lib/auth/server";
import { db } from "@/lib/db";
import {
  roadmapsTable,
  conceptsTable,
  importsTable,
  subjectsTable,
  usersTable,
  type Roadmap,
  type Concept,
} from "@/lib/db/schema";
import { aiModel } from "@/lib/ai";
import { roadmapSchema } from "@/lib/ai/schemas";
import { buildRoadmapPrompt } from "@/lib/ai/prompts";

export async function generateRoadmap(
  importId: string,
): Promise<{ success: boolean; roadmapId?: string; error?: string }> {
  try {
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
    if (!importRow.subjectId) return { success: false, error: "Import has no subject" };

    const [userRow] = await db.select().from(usersTable).where(eq(usersTable.id, user.id));
    if (!userRow) return { success: false, error: "User not found" };

    const [subjectRow] = await db
      .select()
      .from(subjectsTable)
      .where(eq(subjectsTable.id, importRow.subjectId));
    if (!subjectRow) return { success: false, error: "Subject not found" };

    const prompt = buildRoadmapPrompt({
      content: importRow.rawContent ?? "",
      primaryGoal: userRow.primaryGoal ?? "Learn the subject thoroughly",
      subjectTitle: subjectRow.title,
      weeklyHours: userRow.weeklyHoursAvailable ?? 5,
    });

    const { text } = await generateText({
      model: aiModel,
      prompt,
      temperature: 0.7,
    });

    const json = text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1);
    const object = roadmapSchema.parse(JSON.parse(json));

    const [roadmapRow] = await db
      .insert(roadmapsTable)
      .values({
        userId: user.id,
        subjectId: importRow.subjectId,
        importId,
        title: object.title,
        estimatedWeeks: object.estimatedWeeks,
        status: "active",
      })
      .returning({ id: roadmapsTable.id });

    const roadmapId = roadmapRow!.id;

    await db.insert(conceptsTable).values(
      object.concepts.map((concept) => ({
        roadmapId,
        subjectId: importRow.subjectId!,
        title: concept.title,
        explanation: concept.explanation,
        orderIndex: concept.orderIndex,
        estimatedMinutes: concept.estimatedMinutes,
      })),
    );

    return { success: true, roadmapId };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return { success: false, error: message };
  }
}

export async function getUserRoadmaps(userId: string): Promise<Roadmap[]> {
  return db
    .select()
    .from(roadmapsTable)
    .where(eq(roadmapsTable.userId, userId))
    .orderBy(desc(roadmapsTable.createdAt));
}

export async function getRoadmapWithConcepts(
  roadmapId: string,
): Promise<{ roadmap: Roadmap; concepts: Concept[] } | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const [roadmap] = await db
    .select()
    .from(roadmapsTable)
    .where(and(eq(roadmapsTable.id, roadmapId), eq(roadmapsTable.userId, user.id)));

  if (!roadmap) return null;

  const concepts = await db
    .select()
    .from(conceptsTable)
    .where(eq(conceptsTable.roadmapId, roadmapId))
    .orderBy(asc(conceptsTable.orderIndex));

  return { roadmap, concepts };
}
