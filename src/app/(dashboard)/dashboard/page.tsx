import Link from "next/link";
import { redirect } from "next/navigation";
import { eq, desc } from "drizzle-orm";
import { createClient } from "@/lib/auth/server";
import { db } from "@/lib/db";
import { roadmapsTable, conceptsTable, subjectsTable, usersTable } from "@/lib/db/schema";
import { signOut } from "@/server/actions/auth";
import { Button } from "@/components/ui/button";

export default async function DashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const [[userRow], roadmaps] = await Promise.all([
    db.select().from(usersTable).where(eq(usersTable.id, user.id)),
    db
      .select({
        id: roadmapsTable.id,
        title: roadmapsTable.title,
        estimatedWeeks: roadmapsTable.estimatedWeeks,
        subjectTitle: subjectsTable.title,
      })
      .from(roadmapsTable)
      .leftJoin(subjectsTable, eq(roadmapsTable.subjectId, subjectsTable.id))
      .where(eq(roadmapsTable.userId, user.id))
      .orderBy(desc(roadmapsTable.createdAt)),
  ]);

  const countByRoadmap: Record<string, number> = {};
  if (roadmaps.length > 0) {
    const allConcepts = await db
      .select({ roadmapId: conceptsTable.roadmapId })
      .from(conceptsTable)
      .innerJoin(roadmapsTable, eq(conceptsTable.roadmapId, roadmapsTable.id))
      .where(eq(roadmapsTable.userId, user.id));

    for (const row of allConcepts) {
      countByRoadmap[row.roadmapId] = (countByRoadmap[row.roadmapId] ?? 0) + 1;
    }
  }

  const displayName = userRow?.name ?? user.email ?? "there";

  return (
    <main className="mx-auto max-w-3xl px-4 py-10">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Welcome back, {displayName}</h1>
        <form action={signOut}>
          <Button type="submit" variant="outline" size="sm">
            Sign out
          </Button>
        </form>
      </div>

      <section className="mt-10">
        {roadmaps.length === 0 ? (
          <div className="flex flex-col items-center gap-4 rounded-lg border border-dashed py-16 text-center">
            <p className="text-gray-500">No roadmaps yet.</p>
            <p className="text-sm text-gray-400">
              Generate your first roadmap from an imported document.
            </p>
            <Link
              href="/onboarding"
              className="mt-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700"
            >
              Generate your first roadmap
            </Link>
          </div>
        ) : (
          <ul className="flex flex-col gap-4">
            {roadmaps.map((roadmap) => (
              <li key={roadmap.id}>
                <Link
                  href={`/roadmap/${roadmap.id}`}
                  className="block rounded-lg border p-5 transition-colors hover:bg-gray-50"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="font-semibold">{roadmap.title}</p>
                      {roadmap.subjectTitle && (
                        <p className="mt-0.5 text-sm text-gray-500">{roadmap.subjectTitle}</p>
                      )}
                    </div>
                    <div className="shrink-0 text-right text-sm text-gray-500">
                      <p>{roadmap.estimatedWeeks ?? "?"} weeks</p>
                      <p>{countByRoadmap[roadmap.id] ?? 0} concepts</p>
                    </div>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
