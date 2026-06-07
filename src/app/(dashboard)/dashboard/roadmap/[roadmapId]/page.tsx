import Link from "next/link";
import { redirect } from "next/navigation";
import { getRoadmapWithConcepts } from "@/server/actions/roadmap";
import { getKnowledgeStatesForConcepts } from "@/server/actions/recall";
import { MasteryBadge } from "@/components/ui/MasteryBadge";

type MasteryLevel = "unseen" | "learning" | "reviewing" | "mastered";

const masteryBorderColor: Record<MasteryLevel, string> = {
  unseen: "rgba(255,255,255,0.15)",
  learning: "#f59e0b",
  reviewing: "#6366f1",
  mastered: "#22c55e",
};

const masteryGlowColor: Record<MasteryLevel, string> = {
  unseen: "rgba(255,255,255,0)",
  learning: "rgba(245,158,11,0.3)",
  reviewing: "rgba(99,102,241,0.3)",
  mastered: "rgba(34,197,94,0.3)",
};

export default async function RoadmapPage({ params }: { params: Promise<{ roadmapId: string }> }) {
  const { roadmapId } = await params;
  const data = await getRoadmapWithConcepts(roadmapId);

  if (!data) {
    redirect("/dashboard");
  }

  const { roadmap, concepts } = data;
  const knowledgeStates = await getKnowledgeStatesForConcepts(concepts.map((c) => c.id));
  const ksMap = new Map(knowledgeStates.map((ks) => [ks.conceptId, ks]));

  const masteredCount = concepts.filter((c) => ksMap.get(c.id)?.masteryLevel === "mastered").length;
  const overallPct = concepts.length > 0 ? Math.round((masteredCount / concepts.length) * 100) : 0;

  return (
    <div>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          marginBottom: 24,
        }}
      >
        <Link
          href="/dashboard/roadmaps"
          style={{
            fontSize: 13,
            color: "var(--text-faint)",
            textDecoration: "none",
            transition: "color 150ms ease",
          }}
        >
          ← Roadmaps
        </Link>
        {roadmap.importId && (
          <Link
            href={`/dashboard/import/${roadmap.importId}/notes`}
            style={{
              fontSize: 13,
              fontWeight: 500,
              color: "#818cf8",
              textDecoration: "none",
              background: "rgba(99,102,241,0.08)",
              border: "1px solid rgba(99,102,241,0.2)",
              borderRadius: 6,
              padding: "5px 12px",
            }}
          >
            AI Notes
          </Link>
        )}
      </div>

      <h1
        style={{
          fontSize: 26,
          fontWeight: 600,
          color: "white",
          letterSpacing: "-0.02em",
          marginBottom: 4,
        }}
      >
        {roadmap.title}
      </h1>
      <p style={{ fontSize: 14, color: "var(--text-muted)", lineHeight: 1.6 }}>
        {roadmap.estimatedWeeks} week{roadmap.estimatedWeeks !== 1 ? "s" : ""} · {concepts.length}{" "}
        concepts
      </p>

      <div style={{ marginTop: 16, marginBottom: 40 }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            fontSize: 12,
            color: "var(--text-muted)",
            marginBottom: 6,
          }}
        >
          <span>
            {masteredCount}/{concepts.length} mastered
          </span>
          <span>{overallPct}%</span>
        </div>
        <div style={{ height: 6, background: "rgba(255,255,255,0.06)", borderRadius: 9999 }}>
          <div
            style={{
              height: "100%",
              width: `${overallPct}%`,
              background: "linear-gradient(90deg, #6366f1, #818cf8)",
              borderRadius: 9999,
            }}
          />
        </div>
      </div>

      <ol
        style={{
          display: "flex",
          flexDirection: "column",
          gap: 8,
          listStyle: "none",
          padding: 0,
          margin: 0,
        }}
      >
        {concepts.map((concept) => {
          const ks = ksMap.get(concept.id);
          const level =
            ((ks?.masteryLevel ?? "unseen") as MasteryLevel) in masteryBorderColor
              ? ((ks?.masteryLevel ?? "unseen") as MasteryLevel)
              : "unseen";
          const borderColor = masteryBorderColor[level];
          const glowColor = masteryGlowColor[level];

          return (
            <li
              key={concept.id}
              style={{
                background: "rgba(255,255,255,0.02)",
                border: "1px solid rgba(255,255,255,0.06)",
                borderLeft: `2px solid ${borderColor}`,
                borderRadius: 12,
                padding: "16px 20px",
                backdropFilter: "blur(12px)",
                WebkitBackdropFilter: "blur(12px)",
                boxShadow: `-2px 0 8px ${glowColor}`,
                transition: "background 200ms ease, box-shadow 200ms ease",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "start",
                  justifyContent: "space-between",
                  gap: 12,
                }}
              >
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p
                    style={{
                      fontSize: 12,
                      fontFamily: "monospace",
                      color: "var(--text-faint)",
                      marginBottom: 4,
                    }}
                  >
                    {String(concept.orderIndex + 1).padStart(2, "0")}
                  </p>
                  <p style={{ fontSize: 15, fontWeight: 500, color: "white" }}>{concept.title}</p>
                </div>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                    flexShrink: 0,
                  }}
                >
                  {concept.estimatedMinutes && (
                    <span
                      style={{
                        fontSize: 12,
                        color: "var(--text-faint)",
                        background: "rgba(255,255,255,0.04)",
                        border: "1px solid rgba(255,255,255,0.06)",
                        borderRadius: 9999,
                        padding: "2px 8px",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {concept.estimatedMinutes} min
                    </span>
                  )}
                  <Link
                    href={`/dashboard/concept/${concept.id}`}
                    style={{ textDecoration: "none" }}
                  >
                    <span
                      style={{
                        background: "#6366f1",
                        color: "white",
                        borderRadius: 6,
                        padding: "4px 10px",
                        fontSize: 12,
                        fontWeight: 500,
                        cursor: "pointer",
                        display: "inline-block",
                        whiteSpace: "nowrap",
                        border: "1px solid rgba(99,102,241,0.5)",
                        boxShadow: "0 0 16px rgba(99,102,241,0.25)",
                      }}
                    >
                      Start recall
                    </span>
                  </Link>
                </div>
              </div>

              {concept.explanation && (
                <p
                  style={{
                    fontSize: 13,
                    color: "var(--text-muted)",
                    marginTop: 10,
                    lineHeight: 1.6,
                    display: "-webkit-box",
                    WebkitLineClamp: 2,
                    WebkitBoxOrient: "vertical",
                    overflow: "hidden",
                  }}
                >
                  {concept.explanation}
                </p>
              )}

              <div style={{ marginTop: 10 }}>
                <MasteryBadge level={level} />
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
