"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { startRecallSession, submitRecallSession } from "@/server/actions/recall";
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

const masteryBadge: Record<string, string | undefined> = {
  unseen: "bg-gray-100 text-gray-600",
  learning: "bg-yellow-50 text-yellow-700",
  reviewing: "bg-blue-50 text-blue-700",
  mastered: "bg-green-50 text-green-700",
};
const defaultBadge = "bg-gray-100 text-gray-600";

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
  const badgeClass = masteryBadge[masteryLevel] ?? defaultBadge;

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
    <main className="mx-auto max-w-2xl px-4 py-10">
      <div className="mb-6 flex items-center justify-between">
        <Link
          href={`/roadmap/${concept.roadmapId}`}
          className="text-sm text-gray-500 hover:text-gray-700"
        >
          ← Back to roadmap
        </Link>
        <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${badgeClass}`}>
          {masteryLevel}
        </span>
      </div>

      <div className="mb-2 flex items-center gap-3">
        <h1 className="text-2xl font-bold">{concept.title}</h1>
        {concept.estimatedMinutes && (
          <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-600">
            {concept.estimatedMinutes} min
          </span>
        )}
      </div>

      {knowledgeState?.nextReviewAt && phase === "idle" && (
        <p className="mb-4 text-xs text-gray-400">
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
          <Card className="mb-6">
            <CardHeader>
              <CardTitle>Explanation</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm leading-relaxed text-gray-700">{concept.explanation}</p>
            </CardContent>
          </Card>

          {error && <p className="mb-4 text-sm text-red-600">{error}</p>}

          <Button onClick={handleStart} disabled={isPending} size="lg">
            {isPending ? "Generating questions…" : "Start Recall Session"}
          </Button>
        </>
      )}

      {phase === "session" && currentQuestion && (
        <div>
          <p className="mb-4 text-xs text-gray-400">
            Question {currentIndex + 1} of {questions.length}
          </p>

          <Card className="mb-6">
            <CardContent className="pt-4">
              <p className="mb-4 font-medium">{currentQuestion.question}</p>

              {currentQuestion.type === "multiple_choice" && currentQuestion.options ? (
                <div className="flex flex-col gap-2">
                  {currentQuestion.options.map((option) => (
                    <label key={option} className="flex cursor-pointer items-center gap-3">
                      <input
                        type="radio"
                        name={currentQuestion.id}
                        value={option}
                        checked={answers[currentQuestion.id] === option}
                        onChange={() => handleAnswer(currentQuestion.id, option)}
                        className="accent-blue-600"
                      />
                      <span className="text-sm">{option}</span>
                    </label>
                  ))}
                </div>
              ) : (
                <textarea
                  className="w-full rounded-lg border border-gray-200 p-3 text-sm focus:border-blue-400 focus:outline-none"
                  rows={4}
                  placeholder="Type your answer…"
                  value={answers[currentQuestion.id] ?? ""}
                  onChange={(e) => handleAnswer(currentQuestion.id, e.target.value)}
                />
              )}
            </CardContent>
          </Card>

          <div className="flex items-center justify-between">
            <div className="flex gap-2">
              <Button
                variant="outline"
                onClick={handlePrev}
                disabled={currentIndex === 0 || isPending}
              >
                Previous
              </Button>
              {currentIndex < questions.length - 1 ? (
                <Button variant="outline" onClick={handleNext} disabled={isPending}>
                  Next
                </Button>
              ) : null}
            </div>

            {allAnswered && (
              <Button onClick={handleSubmit} disabled={isPending}>
                {isPending ? "Evaluating…" : "Submit Answers"}
              </Button>
            )}
          </div>

          {error && <p className="mt-4 text-sm text-red-600">{error}</p>}
        </div>
      )}

      {phase === "results" && results && (
        <div>
          <div className="mb-6 rounded-xl bg-gray-50 p-6 text-center">
            <p className="text-4xl font-bold text-gray-900">{Math.round(results.score * 100)}%</p>
            <p className="mt-1 text-sm text-gray-500">overall score</p>
            <span
              className={`mt-3 inline-block rounded-full px-3 py-1 text-xs font-medium capitalize ${masteryBadge[results.masteryLevel] ?? defaultBadge}`}
            >
              {results.masteryLevel}
            </span>
          </div>

          <Card className="mb-4">
            <CardHeader>
              <CardTitle>Feedback</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-gray-700">{results.feedback}</p>
            </CardContent>
          </Card>

          <div className="mb-6 flex flex-col gap-3">
            {results.questionFeedback.map((qf, i) => {
              const q = questions.find((q) => q.id === qf.id);
              return (
                <Card key={qf.id} size="sm">
                  <CardContent className="pt-3">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-medium">{q?.question ?? `Question ${i + 1}`}</p>
                      <span
                        className={`shrink-0 rounded-full px-2 py-0.5 text-xs ${qf.correct ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"}`}
                      >
                        {qf.correct ? "Correct" : "Incorrect"}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-gray-500">{qf.explanation}</p>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          <p className="mb-6 text-xs text-gray-400">
            Next review:{" "}
            {results.nextReviewAt.toLocaleDateString(undefined, {
              month: "long",
              day: "numeric",
              year: "numeric",
            })}
          </p>

          <Link href={`/roadmap/${concept.roadmapId}`}>
            <Button variant="outline">Back to roadmap</Button>
          </Link>
        </div>
      )}
    </main>
  );
}
