"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { startRecallSession, submitRecallSession } from "@/server/actions/recall";
import { MasteryBadge } from "@/components/ui/MasteryBadge";
import type { Concept, KnowledgeState } from "@/lib/db/schema";

type Question = {
  id: string;
  type: "open_ended" | "multiple_choice";
  question: string;
  options?: string[];
  correctAnswer: string;
};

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

export function ConceptView({
  concept,
  knowledgeState,
}: {
  concept: Concept;
  knowledgeState: KnowledgeState | null;
}) {
  const [phase, setPhase] = useState<"idle" | "session" | "results">("idle");
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [results, setResults] = useState<Results | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const masteryLevel = knowledgeState?.masteryLevel ?? "unseen";

  function handleStart() {
    setError(null);
    startTransition(async () => {
      const result = await startRecallSession(concept.id);
      if (!result.success || !result.sessionId || !result.questions) {
        setError(result.error ?? "Failed to start session");
        return;
      }
      setSessionId(result.sessionId);
      setQuestions(result.questions as Question[]);
      setCurrentIndex(0);
      setAnswers({});
      setPhase("session");
    });
  }

  function handleAnswer(questionId: string, value: string) {
    setAnswers((prev) => ({ ...prev, [questionId]: value }));
  }

  function handleNext() {
    if (currentIndex < questions.length - 1) {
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

  const allAnswered = questions.length > 0 && questions.every((q) => answers[q.id]?.trim());
  const currentQuestion = questions[currentIndex];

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

          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
            <button
              onClick={handleStart}
              disabled={isPending}
              style={{
                width: "100%",
                maxWidth: 320,
                height: 44,
                background: "#10b981",
                color: "white",
                border: "1px solid rgba(16,185,129,0.5)",
                borderRadius: "var(--radius)",
                fontSize: 15,
                fontWeight: 500,
                letterSpacing: "-0.01em",
                cursor: isPending ? "not-allowed" : "pointer",
                opacity: isPending ? 0.6 : 1,
                boxShadow: "0 0 20px rgba(16,185,129,0.3)",
                transition: "box-shadow 150ms ease",
              }}
            >
              {isPending ? "Generating questions…" : "Start Recall Session"}
            </button>
            <p style={{ fontSize: 13, color: "var(--text-faint)" }}>
              Answer questions to test your understanding
            </p>
          </div>
        </>
      )}

      {phase === "session" && currentQuestion && (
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
            Question {currentIndex + 1} of {questions.length}
          </p>

          <div
            style={{
              background: "rgba(255,255,255,0.02)",
              border: "1px solid rgba(255,255,255,0.06)",
              borderLeft: "2px solid #10b981",
              borderRadius: 12,
              padding: "20px 20px 20px 18px",
              marginBottom: 20,
              backdropFilter: "blur(12px)",
              WebkitBackdropFilter: "blur(12px)",
              boxShadow: "-2px 0 8px rgba(16,185,129,0.2)",
            }}
          >
            <p style={{ fontSize: 16, fontWeight: 500, color: "white", marginBottom: 16 }}>
              {currentQuestion.question}
            </p>

            {currentQuestion.type === "multiple_choice" && currentQuestion.options ? (
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {currentQuestion.options.map((option) => {
                  const isSelected = answers[currentQuestion.id] === option;
                  return (
                    <label
                      key={option}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 12,
                        background: isSelected ? "rgba(16,185,129,0.1)" : "rgba(255,255,255,0.02)",
                        border: isSelected
                          ? "1px solid rgba(16,185,129,0.4)"
                          : "1px solid rgba(255,255,255,0.06)",
                        borderRadius: "var(--radius)",
                        padding: "12px 16px",
                        cursor: "pointer",
                        boxShadow: isSelected ? "0 0 0 1px rgba(16,185,129,0.2)" : "none",
                        transition: "background 150ms ease, border-color 150ms ease",
                      }}
                    >
                      <input
                        type="radio"
                        name={currentQuestion.id}
                        value={option}
                        checked={isSelected}
                        onChange={() => handleAnswer(currentQuestion.id, option)}
                        style={{ display: "none" }}
                      />
                      <span
                        style={{
                          width: 16,
                          height: 16,
                          borderRadius: "50%",
                          border: isSelected
                            ? "4px solid #10b981"
                            : "1px solid rgba(255,255,255,0.2)",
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
            ) : (
              <textarea
                style={{
                  width: "100%",
                  borderRadius: "var(--radius)",
                  border: "1px solid rgba(255,255,255,0.08)",
                  background: "rgba(255,255,255,0.03)",
                  padding: 12,
                  fontSize: 14,
                  color: "white",
                  minHeight: 120,
                  outline: "none",
                  resize: "vertical",
                  transition: "border-color 200ms ease",
                  boxSizing: "border-box",
                }}
                placeholder="Type your answer…"
                value={answers[currentQuestion.id] ?? ""}
                onChange={(e) => handleAnswer(currentQuestion.id, e.target.value)}
                onFocus={(e) => (e.target.style.borderColor = "rgba(16,185,129,0.5)")}
                onBlur={(e) => (e.target.style.borderColor = "rgba(255,255,255,0.08)")}
              />
            )}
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
              {currentIndex < questions.length - 1 && (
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
                  background: "#10b981",
                  color: "white",
                  border: "1px solid rgba(16,185,129,0.5)",
                  borderRadius: "var(--radius)",
                  padding: "8px 20px",
                  fontSize: 14,
                  fontWeight: 500,
                  letterSpacing: "-0.01em",
                  cursor: isPending ? "not-allowed" : "pointer",
                  opacity: isPending ? 0.6 : 1,
                  boxShadow: "0 0 20px rgba(16,185,129,0.3)",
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
                color: results.score >= 0.6 ? "#4ade80" : "#f87171",
                textShadow:
                  results.score >= 0.6
                    ? "0 0 30px rgba(34,197,94,0.5)"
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
              const q = questions.find((q) => q.id === qf.id);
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
                    <p style={{ fontSize: 13, fontWeight: 500, color: "white" }}>
                      {q?.question ?? `Question ${i + 1}`}
                    </p>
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
                background: "rgba(16,185,129,0.08)",
                border: "1px solid rgba(16,185,129,0.2)",
                borderRadius: 9999,
                padding: "4px 12px",
                fontSize: 12,
                color: "#10b981",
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
