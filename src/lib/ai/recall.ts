import { generateObject } from "ai";
import { z } from "zod";
import { geminiFlash } from "@/lib/ai";
import { activitySchema } from "@/lib/ai/schemas";

export type { Activity } from "@/lib/ai/schemas";

// Flat schema for generateObject — discriminated union and tuple types generate
// JSON Schema constructs (oneOf, prefixItems) that Groq rejects at validation time.
const generationSchema = z.object({
  activities: z.array(
    z.object({
      id: z.string(),
      type: z.enum(["mcq", "matching", "fill_blank", "true_false"]),
      question: z.string().optional(),
      options: z.array(z.string()).optional(),
      correctIndex: z.number().int().optional(),
      instruction: z.string().optional(),
      pairs: z.array(z.object({ term: z.string(), definition: z.string() })).optional(),
      sentence: z.string().optional(),
      answer: z.string().optional(),
      statement: z.string().optional(),
      isTrue: z.boolean().optional(),
      explanation: z.string(),
    }),
  ),
});

export const activityCountByDifficulty = {
  easy: 6,
  medium: 9,
  hard: 12,
} as const;

export type Difficulty = keyof typeof activityCountByDifficulty;

export type EvaluationResult = {
  score: number;
  feedback: string;
  questionFeedback: { id: string; correct: boolean; explanation: string }[];
};

export async function generateActivities(params: {
  conceptTitle: string;
  explanation: string;
  difficulty: Difficulty;
}): Promise<{ activities: z.infer<typeof activitySchema>[] }> {
  const count = activityCountByDifficulty[params.difficulty];

  const { object } = await generateObject({
    model: geminiFlash,
    schema: generationSchema,
    providerOptions: { groq: { structuredOutputs: false } },
    prompt: `Return your response as a JSON object with the following structure:

Generate exactly ${count} learning activities to test understanding of the following concept. Mix the activity types: mcq, matching, fill_blank, and true_false.

Concept: ${params.conceptTitle}
Explanation: ${params.explanation}

Requirements:
- Generate exactly ${count} activities with IDs "a1" through "a${count}"
- Mix all 4 types roughly evenly
- mcq: include "question" (string), "options" (array of exactly 4 strings), "correctIndex" (0-3), "explanation"
- matching: include "instruction" (string), "pairs" (array of 3-5 objects with "term" and "definition"), "explanation"
- fill_blank: include "sentence" (string with ___ where the key term was removed), "answer" (the removed term), "explanation"
- true_false: include "statement" (string), "isTrue" (boolean true or false), "explanation"
- Each activity must have "id", "type", and "explanation"
- Difficulty: ${params.difficulty} — ${params.difficulty === "easy" ? "focus on core definitions and basic facts" : params.difficulty === "medium" ? "test comprehension and application" : "require synthesis, edge cases, and deeper analysis"}`,
  });

  // Parse each flat activity through the discriminated union schema, dropping any
  // malformed entries the model produced.
  const activities = object.activities
    .map((a) => activitySchema.safeParse(a))
    .filter((r): r is z.SafeParseSuccess<z.infer<typeof activitySchema>> => r.success)
    .map((r) => r.data);

  return { activities };
}

export function evaluateActivities(params: {
  activities: z.infer<typeof activitySchema>[];
  answers: Record<string, string>;
}): EvaluationResult {
  const questionFeedback = params.activities.map((activity) => {
    const userAnswer = params.answers[activity.id] ?? "";
    let correct = false;

    switch (activity.type) {
      case "mcq":
        correct = parseInt(userAnswer, 10) === activity.correctIndex;
        break;
      case "true_false":
        correct = (userAnswer === "true") === activity.isTrue;
        break;
      case "fill_blank":
        correct = userAnswer.trim().toLowerCase() === activity.answer.trim().toLowerCase();
        break;
      case "matching": {
        try {
          const userPairs = JSON.parse(userAnswer) as Record<string, string>;
          correct = activity.pairs.every(
            (p) => userPairs[p.term]?.trim().toLowerCase() === p.definition.trim().toLowerCase(),
          );
        } catch {
          correct = false;
        }
        break;
      }
    }

    return { id: activity.id, correct, explanation: activity.explanation };
  });

  const correctCount = questionFeedback.filter((qf) => qf.correct).length;
  const score = questionFeedback.length > 0 ? correctCount / questionFeedback.length : 0;

  let feedback: string;
  if (score >= 0.9) {
    feedback = "Excellent work! You have a strong grasp of this concept.";
  } else if (score >= 0.7) {
    feedback = "Good job! Review the incorrect items to solidify your understanding.";
  } else if (score >= 0.5) {
    feedback = "Fair attempt. Focus on the explanations to improve your recall.";
  } else {
    feedback = "Keep practicing. Review the concept and try again.";
  }

  return { score, feedback, questionFeedback };
}
