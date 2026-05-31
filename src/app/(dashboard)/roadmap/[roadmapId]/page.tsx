import Link from "next/link";
import { redirect } from "next/navigation";
import { getRoadmapWithConcepts } from "@/server/actions/roadmap";
import { getKnowledgeStatesForConcepts } from "@/server/actions/recall";

const masteryBadgeMap = {
  unseen: { bg: "bg-gray-100", text: "text-gray-600", label: "Unseen" },
  learning: { bg: "bg-yellow-50", text: "text-yellow-700", label: "Learning" },
  reviewing: { bg: "bg-blue-50", text: "text-blue-700", label: "Reviewing" },
  mastered: { bg: "bg-green-50", text: "text-green-700", label: "Mastered" },
} as const;
type MasteryLevel = keyof typeof masteryBadgeMap;

export default async function RoadmapPage({ params }: { params: Promise<{ roadmapId: string }> }) {
  const { roadmapId } = await params;
  const data = await getRoadmapWithConcepts(roadmapId);

  if (!data) {
    redirect("/dashboard");
  }

  const { roadmap, concepts } = data;
  const knowledgeStates = await getKnowledgeStatesForConcepts(concepts.map((c) => c.id));
  const ksMap = new Map(knowledgeStates.map((ks) => [ks.conceptId, ks]));

  return (
    <main className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="text-3xl font-bold">{roadmap.title}</h1>
      <p className="mt-2 text-sm text-gray-500">
        {roadmap.estimatedWeeks} weeks · {concepts.length} concepts
      </p>

      <ol className="mt-8 flex flex-col gap-4">
        {concepts.map((concept) => {
          const ks = ksMap.get(concept.id);
          const level = (ks?.masteryLevel ?? "unseen") as MasteryLevel;
          const badge = masteryBadgeMap[level] ?? masteryBadgeMap.unseen;

          return (
            <li key={concept.id} className="rounded-lg border p-5">
              <div className="flex items-start justify-between gap-4">
                <Link href={`/concept/${concept.id}`} className="font-semibold hover:text-blue-600">
                  {concept.orderIndex + 1}. {concept.title}
                </Link>
                <div className="flex shrink-0 items-center gap-2">
                  <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-600">
                    {concept.estimatedMinutes} min
                  </span>
                  <Link
                    href={`/concept/${concept.id}`}
                    className="rounded-full bg-blue-600 px-2.5 py-0.5 text-xs font-medium text-white hover:bg-blue-700"
                  >
                    Start recall
                  </Link>
                </div>
              </div>
              <p className="mt-2 text-sm text-gray-700">{concept.explanation}</p>
              <span
                className={`mt-3 inline-block rounded-full px-2 py-0.5 text-xs ${badge.bg} ${badge.text}`}
              >
                {badge.label}
              </span>
            </li>
          );
        })}
      </ol>
    </main>
  );
}
