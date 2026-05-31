import { generateText } from "ai";
import { z } from "zod";
import { aiModel } from "@/lib/ai";

export const questionSchema = z.object({
  questions: z
    .array(
      z.object({
        id: z.string(),
        type: z.enum(["open_ended", "multiple_choice"]),
        question: z.string(),
        options: z.array(z.string()).optional(),
        correctAnswer: z.string(),
      }),
    )
    .min(2)
    .max(4),
});

export const evaluationSchema = z.object({
  score: z.number().min(0).max(1),
  feedback: z.string(),
  questionFeedback: z.array(
    z.object({
      id: z.string(),
      correct: z.boolean(),
      explanation: z.string(),
    }),
  ),
});

function sanitizeJson(raw: string): string {
  // Walk character-by-character, tracking whether we're inside a JSON string.
  // - Escape any literal control characters that LLMs embed inside string values.
  // - Strip // line comments and /* block comments */ outside of strings.
  let inString = false;
  let escaped = false;
  const out: string[] = [];

  for (let i = 0; i < raw.length; i++) {
    const ch = raw[i]!;

    if (escaped) {
      out.push(ch);
      escaped = false;
      continue;
    }

    if (ch === "\\" && inString) {
      out.push(ch);
      escaped = true;
      continue;
    }

    if (ch === '"') {
      inString = !inString;
      out.push(ch);
      continue;
    }

    if (inString) {
      // Escape all ASCII control characters, not just the common three.
      const code = ch.charCodeAt(0);
      if (code < 0x20) {
        if (ch === "\n") {
          out.push("\\n");
          continue;
        }
        if (ch === "\r") {
          out.push("\\r");
          continue;
        }
        if (ch === "\t") {
          out.push("\\t");
          continue;
        }
        out.push(`\\u${code.toString(16).padStart(4, "0")}`);
        continue;
      }
      out.push(ch);
      continue;
    }

    // Outside strings: strip // line comments
    if (ch === "/" && raw[i + 1] === "/") {
      while (i < raw.length && raw[i] !== "\n") i++;
      continue;
    }

    // Outside strings: strip /* block comments */
    if (ch === "/" && raw[i + 1] === "*") {
      i += 2;
      while (i < raw.length - 1 && !(raw[i] === "*" && raw[i + 1] === "/")) i++;
      i++; // skip closing /
      continue;
    }

    out.push(ch);
  }

  return out.join("");
}

function removeTrailingCommas(json: string): string {
  // Remove trailing commas before ] or } that some models emit.
  return json.replace(/,(\s*[}\]])/g, "$1");
}

function extractJson(text: string): unknown {
  // Strip markdown code fences that models add despite being told not to
  const stripped = text.replace(/```(?:json)?/g, "").trim();

  const start = stripped.indexOf("{");
  const end = stripped.lastIndexOf("}");
  if (start === -1 || end === -1) throw new Error("No JSON object found in model response");

  const raw = stripped.slice(start, end + 1);

  try {
    return JSON.parse(raw);
  } catch {
    return JSON.parse(removeTrailingCommas(sanitizeJson(raw)));
  }
}

export async function generateQuestions(params: {
  conceptTitle: string;
  explanation: string;
}): Promise<z.infer<typeof questionSchema>> {
  const { text } = await generateText({
    model: aiModel,
    prompt: `Generate 2-4 questions to test understanding of the following concept. Return ONLY a raw JSON object, no markdown, no explanation.

Concept: ${params.conceptTitle}
Explanation: ${params.explanation}

Return this exact JSON structure:
{
  "questions": [
    {
      "id": "q1",
      "type": "multiple_choice",
      "question": "...",
      "options": ["A", "B", "C", "D"],
      "correctAnswer": "A"
    },
    {
      "id": "q2",
      "type": "open_ended",
      "question": "...",
      "correctAnswer": "..."
    }
  ]
}

Requirements:
- 2 to 4 questions total
- Mix of open_ended and multiple_choice types
- multiple_choice must include an "options" array with 3-4 choices
- open_ended must NOT include an "options" field
- Questions test genuine understanding, not just word recall
- All string values must be on a single line — no literal newlines inside strings`,
  });

  return questionSchema.parse(extractJson(text));
}

export async function evaluateAnswers(params: {
  conceptTitle: string;
  questions: z.infer<typeof questionSchema>["questions"];
  answers: Record<string, string>;
}): Promise<z.infer<typeof evaluationSchema>> {
  const qa = params.questions.map((q) => ({
    id: q.id,
    question: q.question,
    correctAnswer: q.correctAnswer,
    userAnswer: params.answers[q.id] ?? "(no answer)",
  }));

  const { text } = await generateText({
    model: aiModel,
    prompt: `Evaluate the user's answers for the concept "${params.conceptTitle}". Return ONLY a raw JSON object, no markdown, no explanation.

${qa
  .map(
    (item) => `[${item.id}] ${item.question}
  Correct answer: ${item.correctAnswer}
  User answered: ${item.userAnswer}`,
  )
  .join("\n\n")}

Return this exact JSON structure:
{
  "score": 0.75,
  "feedback": "Overall summary of performance...",
  "questionFeedback": [
    { "id": "q1", "correct": true, "explanation": "..." },
    { "id": "q2", "correct": false, "explanation": "..." }
  ]
}

Requirements:
- score is a float 0.0-1.0 (average across all questions)
- Allow partial credit for open-ended answers
- questionFeedback must have one entry per question, using the same ids
- All string values must be on a single line — no literal newlines inside strings`,
  });

  return evaluationSchema.parse(extractJson(text));
}
