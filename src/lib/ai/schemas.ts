import { z } from "zod";

export const mcqActivitySchema = z.object({
  id: z.string(),
  type: z.literal("mcq"),
  question: z.string(),
  options: z.tuple([z.string(), z.string(), z.string(), z.string()]),
  correctIndex: z.number().int().min(0).max(3),
  explanation: z.string(),
});

export const matchingActivitySchema = z.object({
  id: z.string(),
  type: z.literal("matching"),
  instruction: z.string(),
  pairs: z
    .array(z.object({ term: z.string(), definition: z.string() }))
    .min(3)
    .max(5),
  explanation: z.string(),
});

export const fillBlankActivitySchema = z.object({
  id: z.string(),
  type: z.literal("fill_blank"),
  sentence: z.string(),
  answer: z.string(),
  explanation: z.string(),
});

export const trueFalseActivitySchema = z.object({
  id: z.string(),
  type: z.literal("true_false"),
  statement: z.string(),
  isTrue: z.boolean(),
  explanation: z.string(),
});

export const activitySchema = z.discriminatedUnion("type", [
  mcqActivitySchema,
  matchingActivitySchema,
  fillBlankActivitySchema,
  trueFalseActivitySchema,
]);

export const sessionActivitiesSchema = z.object({
  activities: z.array(activitySchema).min(6).max(12),
});

export type Activity = z.infer<typeof activitySchema>;
export type SessionActivities = z.infer<typeof sessionActivitiesSchema>;

export const conceptSchema = z.object({
  title: z.string().min(3).max(100),
  explanation: z.string().min(50).max(1000),
  orderIndex: z.number().int().min(0),
  estimatedMinutes: z.number().int().min(5).max(480),
});

export const roadmapSchema = z.object({
  title: z.string().min(5).max(150),
  estimatedWeeks: z.number().int().min(1).max(52),
  concepts: z.array(conceptSchema).min(3).max(30),
});

export type RoadmapOutput = z.infer<typeof roadmapSchema>;

export const keyConceptSchema = z.object({
  term: z.string(),
  definition: z.string(),
  example: z.string(),
});

// Constraints intentionally omitted — Groq rejects minItems/maxItems/minLength
// annotations at validation time. Quantity is enforced via the prompt instead.
export const notesOutputSchema = z.object({
  summary: z.string(),
  keyConcepts: z.array(keyConceptSchema),
  examples: z.array(z.string()),
  mnemonics: z.array(z.string()),
});

export type NotesOutput = z.infer<typeof notesOutputSchema>;
export type KeyConcept = z.infer<typeof keyConceptSchema>;
