import { redirect } from "next/navigation";
import { getRoadmapWithConcepts } from "@/server/actions/roadmap";

export default async function RoadmapPage({ params }: { params: Promise<{ roadmapId: string }> }) {
  const { roadmapId } = await params;
  const data = await getRoadmapWithConcepts(roadmapId);

  if (!data) {
    redirect("/dashboard");
  }

  const { roadmap, concepts } = data;

  return (
    <main className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="text-3xl font-bold">{roadmap.title}</h1>
      <p className="mt-2 text-sm text-gray-500">
        {roadmap.estimatedWeeks} weeks · {concepts.length} concepts
      </p>

      <ol className="mt-8 flex flex-col gap-4">
        {concepts.map((concept) => (
          <li key={concept.id} className="rounded-lg border p-5">
            <div className="flex items-start justify-between gap-4">
              <span className="font-semibold">
                {concept.orderIndex + 1}. {concept.title}
              </span>
              <span className="shrink-0 rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-600">
                {concept.estimatedMinutes} min
              </span>
            </div>
            <p className="mt-2 text-sm text-gray-700">{concept.explanation}</p>
            <span className="mt-3 inline-block rounded-full bg-blue-50 px-2 py-0.5 text-xs text-blue-600">
              unseen
            </span>
          </li>
        ))}
      </ol>

      <button className="mt-8 rounded-lg bg-blue-600 px-6 py-3 font-medium text-white hover:bg-blue-700">
        Start learning
      </button>
    </main>
  );
}
