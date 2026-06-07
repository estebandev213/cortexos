"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { startRecallSession, submitRecallSession } from "@/server/actions/recall";
import { MasteryBadge } from "@/components/ui/MasteryBadge";
import type { Concept, KnowledgeState } from "@/lib/db/schema";
import type { Activity } from "@/lib/ai/schemas";
import type { Difficulty } from "@/lib/ai/recall";

type QuestionFeedback = {
  id: string;
  correct: boolean;
  explanation: string;
};

type Results = {
  score: number;
  feedback: string;
  questionFeedback: QuestionFeedback[];
  nextReviewAt: Date;
  masteryLevel: string;
};

const ghostBtn = {
  background: "rgba(255,255,255,0.04)",
  color: "rgba(255,255,255,0.7)",
  border: "1px solid rgba(255,255,255,0.08)",
  borderRadius: "var(--radius)",
  padding: "8px 16px",
  fontSize: 14,
  cursor: "pointer",
  transition: "background 150ms ease, border-color 150ms ease",
} as const;

function getActivityLabel(activity: Activity): string {
  switch (activity.type) {
    case "mcq":
      return activity.question;
    case "fill_blank":
      return activity.sentence;
    case "true_false":
      return activity.statement;
    case "matching":
      return activity.instruction;
  }
}

function isActivityAnswered(activity: Activity, answers: Record<string, string>): boolean {
  const val = answers[activity.id] ?? "";
  if (!val.trim()) return false;
  if (activity.type === "matching") {
    try {
      const parsed = JSON.parse(val) as Record<string, string>;
      return activity.pairs.every((p) => (parsed[p.term] ?? "").trim().length > 0);
    } catch {
      return false;
    }
  }
  return true;
}

function ActivityCard({
  activity,
  answers,
  onAnswer,
}: {
  activity: Activity;
  answers: Record<string, string>;
  onAnswer: (id: string, value: string) => void;
}) {
  const current = answers[activity.id] ?? "";

  if (activity.type === "mcq") {
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        <p style={{ fontSize: 16, fontWeight: 500, color: "white", marginBottom: 8 }}>
          {activity.question}
        </p>
        {activity.options.map((option, i) => {
          const isSelected = current === String(i);
          return (
            <label
              key={i}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 12,
                background: isSelected ? "rgba(99,102,241,0.1)" : "rgba(255,255,255,0.02)",
                border: isSelected
                  ? "1px solid rgba(99,102,241,0.4)"
                  : "1px solid rgba(255,255,255,0.06)",
                borderRadius: "var(--radius)",
                padding: "12px 16px",
                cursor: "pointer",
                transition: "background 150ms ease, border-color 150ms ease",
              }}
            >
              <input
                type="radio"
                name={activity.id}
                value={String(i)}
                checked={isSelected}
                onChange={() => onAnswer(activity.id, String(i))}
                style={{ display: "none" }}
              />
              <span
                style={{
                  width: 16,
                  height: 16,
                  borderRadius: "50%",
                  border: isSelected ? "4px solid #6366f1" : "1px solid rgba(255,255,255,0.2)",
                  flexShrink: 0,
                  background: "transparent",
                  transition: "border 150ms ease",
                }}
              />
              <span style={{ fontSize: 14, color: "white" }}>{option}</span>
            </label>
          );
        })}
      </div>
    );
  }

  if (activity.type === "true_false") {
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        <p style={{ fontSize: 16, fontWeight: 500, color: "white", marginBottom: 8 }}>
          {activity.statement}
        </p>
        <div style={{ display: "flex", gap: 8 }}>
          {(["true", "false"] as const).map((val) => {
            const isSelected = current === val;
            return (
              <button
                key={val}
                onClick={() => onAnswer(activity.id, val)}
                style={{
                  flex: 1,
                  padding: "12px 16px",
                  background: isSelected ? "rgba(99,102,241,0.1)" : "rgba(255,255,255,0.02)",
                  border: isSelected
                    ? "1px solid rgba(99,102,241,0.4)"
                    : "1px solid rgba(255,255,255,0.06)",
                  borderRadius: "var(--radius)",
                  fontSize: 14,
                  fontWeight: 500,
                  color: isSelected ? "#818cf8" : "rgba(255,255,255,0.7)",
                  cursor: "pointer",
                  textTransform: "capitalize",
                  transition: "background 150ms ease, border-color 150ms ease, color 150ms ease",
                }}
              >
                {val === "true" ? "True" : "False"}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  if (activity.type === "fill_blank") {
    return (
      <div>
        <p
          style={{
            fontSize: 16,
            fontWeight: 500,
            color: "white",
            marginBottom: 16,
            lineHeight: 1.6,
          }}
        >
          {activity.sentence}
        </p>
        <input
          type="text"
          style={{
            width: "100%",
            borderRadius: "var(--radius)",
            border: "1px solid rgba(255,255,255,0.08)",
            background: "rgba(255,255,255,0.03)",
            padding: "10px 12px",
            fontSize: 14,
            color: "white",
            outline: "none",
            boxSizing: "border-box",
            transition: "border-color 200ms ease",
          }}
          placeholder="Fill in the blank…"
          value={current}
          onChange={(e) => onAnswer(activity.id, e.target.value)}
          onFocus={(e) => (e.target.style.borderColor = "rgba(99,102,241,0.5)")}
          onBlur={(e) => (e.target.style.borderColor = "rgba(255,255,255,0.08)")}
        />
      </div>
    );
  }

  // matching
  const userPairs: Record<string, string> = (() => {
    try {
      return JSON.parse(current) as Record<string, string>;
    } catch {
      return {};
    }
  })();

  const definitions = activity.pairs.map((p) => p.definition);

  function handleMatchSelect(term: string, definition: string) {
    const updated = { ...userPairs, [term]: definition };
    onAnswer(activity.id, JSON.stringify(updated));
  }

  return (
    <div>
      <p style={{ fontSize: 16, fontWeight: 500, color: "white", marginBottom: 16 }}>
        {activity.instruction}
      </p>
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        {activity.pairs.map((pair) => {
          const selected = userPairs[pair.term] ?? "";
          return (
            <div key={pair.term} style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <span
                style={{
                  flex: 1,
                  fontSize: 14,
                  color: "rgba(255,255,255,0.8)",
                  background: "rgba(255,255,255,0.03)",
                  border: "1px solid rgba(255,255,255,0.06)",
                  borderRadius: "var(--radius)",
                  padding: "8px 12px",
                }}
              >
                {pair.term}
              </span>
              <span style={{ color: "rgba(255,255,255,0.3)", fontSize: 12 }}>→</span>
              <select
                value={selected}
                onChange={(e) => handleMatchSelect(pair.term, e.target.value)}
                style={{
                  flex: 2,
                  fontSize: 13,
                  color: selected ? "white" : "rgba(255,255,255,0.4)",
                  background: selected ? "rgba(99,102,241,0.06)" : "rgba(255,255,255,0.03)",
                  border: selected
                    ? "1px solid rgba(99,102,241,0.3)"
                    : "1px solid rgba(255,255,255,0.06)",
                  borderRadius: "var(--radius)",
                  padding: "8px 10px",
                  outline: "none",
                  cursor: "pointer",
                }}
              >
                <option value="" disabled>
                  Select definition…
                </option>
                {definitions.map((def) => (
                  <option key={def} value={def} style={{ background: "#1a1a2e", color: "white" }}>
                    {def}
                  </option>
                ))}
              </select>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function ConceptView({
  concept,
  knowledgeState,
}: {
  concept: Concept;
  knowledgeState: KnowledgeState | null;
}) {
  const [phase, setPhase] = useState<"idle" | "session" | "results">("idle");
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [results, setResults] = useState<Results | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const [difficulty, setDifficulty] = useState<Difficulty>("medium");

  const masteryLevel = knowledgeState?.masteryLevel ?? "unseen";

  function handleStart() {
    setError(null);
    startTransition(async () => {
      const result = await startRecallSession(concept.id, difficulty);
      if (!result.success || !result.sessionId || !result.activities) {
        setError(result.error ?? "Failed to start session");
        return;
      }
      setSessionId(result.sessionId);
      setActivities(result.activities);
      setCurrentIndex(0);
      setAnswers({});
      setPhase("session");
    });
  }

  function handleAnswer(activityId: string, value: string) {
    setAnswers((prev) => ({ ...prev, [activityId]: value }));
  }

  function handleNext() {
    if (currentIndex < activities.length - 1) {
      setCurrentIndex((i) => i + 1);
    }
  }

  function handlePrev() {
    if (currentIndex > 0) {
      setCurrentIndex((i) => i - 1);
    }
  }

  function handleSubmit() {
    if (!sessionId) return;
    setError(null);
    startTransition(async () => {
      const result = await submitRecallSession(sessionId, answers);
      if (!result.success) {
        setError(result.error ?? "Failed to submit answers");
        return;
      }
      setResults({
        score: result.score!,
        feedback: result.feedback!,
        questionFeedback: result.questionFeedback!,
        nextReviewAt: new Date(result.nextReviewAt!),
        masteryLevel: result.masteryLevel!,
      });
      setPhase("results");
    });
  }

  const allAnswered =
    activities.length > 0 && activities.every((a) => isActivityAnswered(a, answers));
  const currentActivity = activities[currentIndex];

  return (
    <div>
      <Link
        href={`/dashboard/roadmap/${concept.roadmapId}`}
        style={{
          fontSize: 13,
          color: "var(--text-faint)",
          textDecoration: "none",
          display: "inline-block",
          marginBottom: 24,
          transition: "color 150ms ease",
        }}
      >
        ← Back to roadmap
      </Link>

      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 12,
          flexWrap: "wrap",
          marginBottom: 8,
        }}
      >
        <h1
          style={{
            fontSize: 26,
            fontWeight: 600,
            color: "white",
            letterSpacing: "-0.02em",
          }}
        >
          {concept.title}
        </h1>
        <MasteryBadge level={masteryLevel} />
        {concept.estimatedMinutes && (
          <span
            style={{
              fontSize: 12,
              color: "var(--text-faint)",
              background: "rgba(255,255,255,0.04)",
              border: "1px solid rgba(255,255,255,0.06)",
              borderRadius: 9999,
              padding: "2px 8px",
            }}
          >
            {concept.estimatedMinutes} min
          </span>
        )}
      </div>

      {knowledgeState?.nextReviewAt && phase === "idle" && (
        <p style={{ fontSize: 13, color: "var(--text-faint)", marginBottom: 24 }}>
          Next review:{" "}
          {new Date(knowledgeState.nextReviewAt).toLocaleDateString(undefined, {
            month: "short",
            day: "numeric",
            year: "numeric",
          })}
        </p>
      )}

      {phase === "idle" && (
        <>
          <div
            className="ds-card"
            style={{
              padding: 20,
              marginBottom: 24,
              borderLeft: "3px solid #6366f1",
            }}
          >
            <p
              style={{
                fontSize: 11,
                color: "rgba(255,255,255,0.25)",
                letterSpacing: "0.08em",
                textTransform: "uppercase",
                marginBottom: 8,
              }}
            >
              EXPLANATION
            </p>
            <p style={{ fontSize: 15, color: "var(--text-muted)", lineHeight: 1.7 }}>
              {concept.explanation}
            </p>
          </div>

          {error && <p style={{ fontSize: 13, color: "#f87171", marginBottom: 16 }}>{error}</p>}

          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
            {/* Difficulty selector */}
            <div style={{ display: "flex", gap: 8 }}>
              {(["easy", "medium", "hard"] as Difficulty[]).map((d) => {
                const isSelected = difficulty === d;
                const colors: Record<Difficulty, { bg: string; text: string; border: string }> = {
                  easy: {
                    bg: isSelected ? "rgba(34,197,94,0.15)" : "transparent",
                    text: isSelected ? "#4ade80" : "rgba(255,255,255,0.45)",
                    border: isSelected ? "rgba(34,197,94,0.5)" : "rgba(255,255,255,0.1)",
                  },
                  medium: {
                    bg: isSelected ? "rgba(245,158,11,0.15)" : "transparent",
                    text: isSelected ? "#fbbf24" : "rgba(255,255,255,0.45)",
                    border: isSelected ? "rgba(245,158,11,0.5)" : "rgba(255,255,255,0.1)",
                  },
                  hard: {
                    bg: isSelected ? "rgba(239,68,68,0.15)" : "transparent",
                    text: isSelected ? "#f87171" : "rgba(255,255,255,0.45)",
                    border: isSelected ? "rgba(239,68,68,0.5)" : "rgba(255,255,255,0.1)",
                  },
                };
                const c = colors[d];
                return (
                  <button
                    key={d}
                    onClick={() => setDifficulty(d)}
                    disabled={isPending}
                    style={{
                      height: 30,
                      padding: "0 16px",
                      borderRadius: 20,
                      border: `1px solid ${c.border}`,
                      background: c.bg,
                      color: c.text,
                      fontSize: 12,
                      fontWeight: isSelected ? 600 : 400,
                      cursor: isPending ? "not-allowed" : "pointer",
                      textTransform: "capitalize",
                      transition: "all 150ms ease",
                    }}
                  >
                    {d}
                  </button>
                );
              })}
            </div>
            <button
              onClick={handleStart}
              disabled={isPending}
              style={{
                width: "100%",
                maxWidth: 320,
                height: 44,
                background: "#6366f1",
                color: "white",
                border: "1px solid rgba(99,102,241,0.5)",
                borderRadius: "var(--radius)",
                fontSize: 15,
                fontWeight: 500,
                letterSpacing: "-0.01em",
                cursor: isPending ? "not-allowed" : "pointer",
                opacity: isPending ? 0.6 : 1,
                boxShadow: "0 0 20px rgba(99,102,241,0.3)",
                transition: "box-shadow 150ms ease",
              }}
            >
              {isPending ? "Generating activities…" : "Start Recall Session"}
            </button>
            <p style={{ fontSize: 13, color: "var(--text-faint)" }}>
              Answer activities to test your understanding
            </p>
          </div>
        </>
      )}

      {phase === "session" && currentActivity && (
        <div>
          <p
            style={{
              fontSize: 11,
              color: "rgba(255,255,255,0.25)",
              letterSpacing: "0.08em",
              textTransform: "uppercase",
              marginBottom: 16,
            }}
          >
            Activity {currentIndex + 1} of {activities.length}
          </p>

          <div
            style={{
              background: "rgba(255,255,255,0.02)",
              border: "1px solid rgba(255,255,255,0.06)",
              borderLeft: "2px solid #6366f1",
              borderRadius: 12,
              padding: "20px 20px 20px 18px",
              marginBottom: 20,
              backdropFilter: "blur(12px)",
              WebkitBackdropFilter: "blur(12px)",
              boxShadow: "-2px 0 8px rgba(99,102,241,0.2)",
            }}
          >
            <ActivityCard activity={currentActivity} answers={answers} onAnswer={handleAnswer} />
          </div>

          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <div style={{ display: "flex", gap: 8 }}>
              <button
                onClick={handlePrev}
                disabled={currentIndex === 0 || isPending}
                style={{
                  ...ghostBtn,
                  opacity: currentIndex === 0 ? 0.4 : 1,
                  cursor: currentIndex === 0 ? "not-allowed" : "pointer",
                }}
              >
                Previous
              </button>
              {currentIndex < activities.length - 1 && (
                <button onClick={handleNext} disabled={isPending} style={ghostBtn}>
                  Next
                </button>
              )}
            </div>

            {allAnswered && (
              <button
                onClick={handleSubmit}
                disabled={isPending}
                style={{
                  background: "#6366f1",
                  color: "white",
                  border: "1px solid rgba(99,102,241,0.5)",
                  borderRadius: "var(--radius)",
                  padding: "8px 20px",
                  fontSize: 14,
                  fontWeight: 500,
                  letterSpacing: "-0.01em",
                  cursor: isPending ? "not-allowed" : "pointer",
                  opacity: isPending ? 0.6 : 1,
                  boxShadow: "0 0 20px rgba(99,102,241,0.3)",
                  transition: "box-shadow 150ms ease",
                }}
              >
                {isPending ? "Evaluating…" : "Submit Answers"}
              </button>
            )}
          </div>

          {error && <p style={{ marginTop: 16, fontSize: 13, color: "#f87171" }}>{error}</p>}
        </div>
      )}

      {phase === "results" && results && (
        <div>
          <div
            className="ds-card"
            style={{
              padding: "40px 24px",
              textAlign: "center",
              marginBottom: 24,
            }}
          >
            <p
              style={{
                fontSize: 56,
                fontWeight: 700,
                lineHeight: 1,
                letterSpacing: "-0.03em",
                color: results.score >= 0.6 ? "#818cf8" : "#f87171",
                textShadow:
                  results.score >= 0.6
                    ? "0 0 30px rgba(99,102,241,0.5)"
                    : "0 0 30px rgba(239,68,68,0.5)",
              }}
            >
              {Math.round(results.score * 100)}%
            </p>
            <p
              style={{
                fontSize: 11,
                color: "rgba(255,255,255,0.25)",
                letterSpacing: "0.08em",
                textTransform: "uppercase",
                marginTop: 8,
              }}
            >
              overall score
            </p>
            <div style={{ marginTop: 12 }}>
              <MasteryBadge level={results.masteryLevel} />
            </div>
          </div>

          <div
            className="ds-card"
            style={{
              padding: "16px 20px",
              marginBottom: 16,
            }}
          >
            <p
              style={{
                fontSize: 11,
                color: "rgba(255,255,255,0.25)",
                letterSpacing: "0.08em",
                textTransform: "uppercase",
                marginBottom: 8,
              }}
            >
              FEEDBACK
            </p>
            <p style={{ fontSize: 14, color: "var(--text-muted)", lineHeight: 1.6 }}>
              {results.feedback}
            </p>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 24 }}>
            {results.questionFeedback.map((qf, i) => {
              const activity = activities.find((a) => a.id === qf.id);
              const label = activity ? getActivityLabel(activity) : `Activity ${i + 1}`;
              return (
                <div
                  key={qf.id}
                  style={{
                    background: "rgba(255,255,255,0.02)",
                    border: "1px solid rgba(255,255,255,0.06)",
                    borderLeft: `2px solid ${qf.correct ? "#22c55e" : "#ef4444"}`,
                    borderRadius: 12,
                    padding: "12px 16px 12px 14px",
                    backdropFilter: "blur(12px)",
                    WebkitBackdropFilter: "blur(12px)",
                    boxShadow: qf.correct
                      ? "-2px 0 8px rgba(34,197,94,0.2)"
                      : "-2px 0 8px rgba(239,68,68,0.2)",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      alignItems: "start",
                      justifyContent: "space-between",
                      gap: 8,
                    }}
                  >
                    <p style={{ fontSize: 13, fontWeight: 500, color: "white" }}>{label}</p>
                    <span
                      style={{
                        fontSize: 12,
                        color: qf.correct ? "#4ade80" : "#f87171",
                        flexShrink: 0,
                        fontWeight: 600,
                      }}
                    >
                      {qf.correct ? "✓" : "✗"}
                    </span>
                  </div>
                  <p
                    style={{
                      fontSize: 12,
                      color: "var(--text-muted)",
                      marginTop: 4,
                      lineHeight: 1.6,
                    }}
                  >
                    {qf.explanation}
                  </p>
                </div>
              );
            })}
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              flexWrap: "wrap",
              gap: 12,
            }}
          >
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                background: "rgba(99,102,241,0.08)",
                border: "1px solid rgba(99,102,241,0.2)",
                borderRadius: 9999,
                padding: "4px 12px",
                fontSize: 12,
                color: "#818cf8",
              }}
            >
              Next review:{" "}
              {results.nextReviewAt.toLocaleDateString(undefined, {
                month: "long",
                day: "numeric",
                year: "numeric",
              })}
            </span>
            <Link
              href={`/dashboard/roadmap/${concept.roadmapId}`}
              style={{ textDecoration: "none" }}
            >
              <button style={ghostBtn}>Back to roadmap</button>
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
