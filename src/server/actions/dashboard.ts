"use server";

import { eq, and, lte, gte, asc, desc, count, inArray, isNotNull, sql } from "drizzle-orm";
import { createClient } from "@/lib/auth/server";
import { db } from "@/lib/db";
import {
  usersTable,
  roadmapsTable,
  subjectsTable,
  conceptsTable,
  knowledgeStatesTable,
  recallSessionsTable,
  type User,
} from "@/lib/db/schema";

export type RoadmapWithStats = {
  id: string;
  title: string;
  status: string;
  estimatedWeeks: number | null;
  subjectTitle: string | null;
  totalConcepts: number;
  masteredConcepts: number;
};

export type ReviewQueueItem = {
  id: string;
  title: string;
  subjectTitle: string | null;
  masteryLevel: string;
  nextReviewAt: Date | null;
  roadmapId: string;
};

export type DashboardStats = {
  totalConcepts: number;
  masteredConcepts: number;
  learningConcepts: number;
  reviewingConcepts: number;
  completedSessions: number;
};

export type DashboardData = {
  user: User;
  roadmaps: RoadmapWithStats[];
  reviewQueue: ReviewQueueItem[];
  stats: DashboardStats;
  sessionsThisWeek: number;
  continueLearningHref: string | null;
};

export async function getDashboardData(userId: string): Promise<DashboardData | null> {
  const supabase = await createClient();
  const {
    data: { user: authUser },
  } = await supabase.auth.getUser();

  if (!authUser || authUser.id !== userId) return null;

  const [userRows, roadmapRows, reviewQueueRows, [statsRow], [sessionRow], [weeklyRow]] =
    await Promise.all([
      db.select().from(usersTable).where(eq(usersTable.id, userId)).limit(1),
      db
        .select({
          id: roadmapsTable.id,
          title: roadmapsTable.title,
          status: roadmapsTable.status,
          estimatedWeeks: roadmapsTable.estimatedWeeks,
          subjectTitle: subjectsTable.title,
        })
        .from(roadmapsTable)
        .leftJoin(subjectsTable, eq(roadmapsTable.subjectId, subjectsTable.id))
        .where(eq(roadmapsTable.userId, userId))
        .orderBy(desc(roadmapsTable.createdAt)),
      db
        .select({
          id: conceptsTable.id,
          title: conceptsTable.title,
          roadmapId: conceptsTable.roadmapId,
          subjectTitle: subjectsTable.title,
          masteryLevel: knowledgeStatesTable.masteryLevel,
          nextReviewAt: knowledgeStatesTable.nextReviewAt,
        })
        .from(knowledgeStatesTable)
        .innerJoin(conceptsTable, eq(knowledgeStatesTable.conceptId, conceptsTable.id))
        .leftJoin(subjectsTable, eq(conceptsTable.subjectId, subjectsTable.id))
        .where(
          and(
            eq(knowledgeStatesTable.userId, userId),
            lte(knowledgeStatesTable.nextReviewAt, sql`now() + interval '2 days'`),
          ),
        )
        .orderBy(asc(knowledgeStatesTable.nextReviewAt))
        .limit(10),
      db
        .select({
          totalConcepts: count(knowledgeStatesTable.id),
          masteredConcepts: sql<number>`count(*) filter (where ${knowledgeStatesTable.masteryLevel} = 'mastered')`,
          learningConcepts: sql<number>`count(*) filter (where ${knowledgeStatesTable.masteryLevel} = 'learning')`,
          reviewingConcepts: sql<number>`count(*) filter (where ${knowledgeStatesTable.masteryLevel} = 'reviewing')`,
        })
        .from(knowledgeStatesTable)
        .where(eq(knowledgeStatesTable.userId, userId)),
      db
        .select({ completedSessions: count(recallSessionsTable.id) })
        .from(recallSessionsTable)
        .where(
          and(eq(recallSessionsTable.userId, userId), isNotNull(recallSessionsTable.completedAt)),
        ),
      db
        .select({ count: count(recallSessionsTable.id) })
        .from(recallSessionsTable)
        .where(
          and(
            eq(recallSessionsTable.userId, userId),
            isNotNull(recallSessionsTable.completedAt),
            gte(recallSessionsTable.completedAt, sql`now() - interval '7 days'`),
          ),
        ),
    ]);

  if (!userRows[0]) return null;

  const roadmapIds = roadmapRows.map((r) => r.id);
  const [conceptCounts, masteredCounts] =
    roadmapIds.length > 0
      ? await Promise.all([
          db
            .select({ roadmapId: conceptsTable.roadmapId, total: count(conceptsTable.id) })
            .from(conceptsTable)
            .where(inArray(conceptsTable.roadmapId, roadmapIds))
            .groupBy(conceptsTable.roadmapId),
          db
            .select({
              roadmapId: conceptsTable.roadmapId,
              mastered: count(knowledgeStatesTable.id),
            })
            .from(conceptsTable)
            .innerJoin(
              knowledgeStatesTable,
              and(
                eq(knowledgeStatesTable.conceptId, conceptsTable.id),
                eq(knowledgeStatesTable.userId, userId),
                eq(knowledgeStatesTable.masteryLevel, "mastered"),
              ),
            )
            .where(inArray(conceptsTable.roadmapId, roadmapIds))
            .groupBy(conceptsTable.roadmapId),
        ])
      : [[], []];

  const totalByRoadmap = new Map(conceptCounts.map((r) => [r.roadmapId, r.total]));
  const masteredByRoadmap = new Map(masteredCounts.map((r) => [r.roadmapId, r.mastered]));

  // Resolve the "Continue Learning" deep link
  let continueLearningHref: string | null = null;
  const nextReview = reviewQueueRows[0];
  const firstRoadmap = roadmapRows[0];
  if (nextReview) {
    continueLearningHref = `/dashboard/concept/${nextReview.id}`;
  } else if (firstRoadmap) {
    const [firstConcept] = await db
      .select({ id: conceptsTable.id })
      .from(conceptsTable)
      .where(eq(conceptsTable.roadmapId, firstRoadmap.id))
      .orderBy(asc(conceptsTable.orderIndex))
      .limit(1);
    if (firstConcept) {
      continueLearningHref = `/dashboard/concept/${firstConcept.id}`;
    }
  }

  return {
    user: userRows[0],
    roadmaps: roadmapRows.map((r) => ({
      ...r,
      totalConcepts: totalByRoadmap.get(r.id) ?? 0,
      masteredConcepts: masteredByRoadmap.get(r.id) ?? 0,
    })),
    reviewQueue: reviewQueueRows,
    stats: {
      totalConcepts: statsRow?.totalConcepts ?? 0,
      masteredConcepts: Number(statsRow?.masteredConcepts ?? 0),
      learningConcepts: Number(statsRow?.learningConcepts ?? 0),
      reviewingConcepts: Number(statsRow?.reviewingConcepts ?? 0),
      completedSessions: sessionRow?.completedSessions ?? 0,
    },
    sessionsThisWeek: weeklyRow?.count ?? 0,
    continueLearningHref,
  };
}

export async function getFullReviewQueue(userId: string): Promise<ReviewQueueItem[]> {
  const supabase = await createClient();
  const {
    data: { user: authUser },
  } = await supabase.auth.getUser();

  if (!authUser || authUser.id !== userId) return [];

  return db
    .select({
      id: conceptsTable.id,
      title: conceptsTable.title,
      roadmapId: conceptsTable.roadmapId,
      subjectTitle: subjectsTable.title,
      masteryLevel: knowledgeStatesTable.masteryLevel,
      nextReviewAt: knowledgeStatesTable.nextReviewAt,
    })
    .from(knowledgeStatesTable)
    .innerJoin(conceptsTable, eq(knowledgeStatesTable.conceptId, conceptsTable.id))
    .leftJoin(subjectsTable, eq(conceptsTable.subjectId, subjectsTable.id))
    .where(
      and(
        eq(knowledgeStatesTable.userId, userId),
        lte(knowledgeStatesTable.nextReviewAt, sql`now() + interval '2 days'`),
      ),
    )
    .orderBy(asc(knowledgeStatesTable.nextReviewAt))
    .limit(100);
}
