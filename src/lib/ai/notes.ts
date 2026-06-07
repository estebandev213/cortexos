"server-only";

import { generateText } from "ai";
import { geminiFlash } from "./index";
import { notesOutputSchema, type NotesOutput } from "./schemas";

export async function generateNotes(sourceContent: string): Promise<NotesOutput> {
  const { text } = await generateText({
    model: geminiFlash,
    prompt: `You are a study notes generator. Create structured study notes from the source content below. Ground every item strictly in the source — do not use general knowledge.

SOURCE CONTENT:
${sourceContent.slice(0, 12000)}

Respond with ONLY a valid JSON object — no markdown, no code fences, no commentary. Use this exact structure:
{
  "summary": "<2-4 sentence paragraph covering the core idea>",
  "keyConcepts": [
    { "term": "<key term>", "definition": "<clear definition>", "example": "<concrete example from the source>" }
  ],
  "examples": ["<example or case study from the source>"],
  "mnemonics": ["<memory aid: acronym, analogy, or rhyme for a key concept>"]
}

Requirements:
- keyConcepts: include 5 to 10 items
- examples: include 2 to 5 items
- mnemonics: include 2 to 4 items`,
  });

  // Strip markdown code fences if the model wraps its output
  const cleaned = text
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/, "");
  const parsed: unknown = JSON.parse(cleaned);
  return notesOutputSchema.parse(parsed);
}
