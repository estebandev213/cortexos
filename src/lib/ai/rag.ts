import { generateText } from "ai";
import { geminiFlash } from "@/lib/ai/index";
import { eq, and, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { importChunksTable, importsTable } from "@/lib/db/schema";
import { embedQuery } from "@/lib/ai/embeddings";

type Confidence = "high" | "medium" | "low";

interface RagAnswer {
  answer: string;
  confidence: Confidence;
}

const CONFIDENCE_VALUES = new Set<string>(["high", "medium", "low"]);

function parseRagResponse(raw: string): RagAnswer {
  const jsonMatch = raw.match(/\{[\s\S]*\}/);
  if (jsonMatch) {
    try {
      const parsed = JSON.parse(jsonMatch[0]) as Record<string, unknown>;
      const answer = typeof parsed["answer"] === "string" ? parsed["answer"] : raw;
      const rawConf = typeof parsed["confidence"] === "string" ? parsed["confidence"] : "low";
      const confidence: Confidence = CONFIDENCE_VALUES.has(rawConf)
        ? (rawConf as Confidence)
        : "low";
      return { answer, confidence };
    } catch {
      // fall through to default
    }
  }
  return { answer: raw.trim(), confidence: "low" };
}

export async function findRelevantChunks(params: {
  query: string;
  userId: string;
  importId?: string;
  subjectId?: string;
  limit?: number;
}): Promise<string[]> {
  const { query, userId, importId, subjectId, limit = 5 } = params;

  const queryEmbedding = await embedQuery(query);
  const vectorLiteral = `[${queryEmbedding.join(",")}]`;

  if (importId) {
    const rows = await db
      .select({ content: importChunksTable.content })
      .from(importChunksTable)
      .where(and(eq(importChunksTable.userId, userId), eq(importChunksTable.importId, importId)))
      .orderBy(sql`${importChunksTable.embedding} <=> ${vectorLiteral}::vector`)
      .limit(limit);
    return rows.map((r) => r.content);
  }

  if (subjectId) {
    const rows = await db
      .select({ content: importChunksTable.content })
      .from(importChunksTable)
      .innerJoin(importsTable, eq(importChunksTable.importId, importsTable.id))
      .where(and(eq(importChunksTable.userId, userId), eq(importsTable.subjectId, subjectId)))
      .orderBy(sql`${importChunksTable.embedding} <=> ${vectorLiteral}::vector`)
      .limit(limit);
    return rows.map((r) => r.content);
  }

  const rows = await db
    .select({ content: importChunksTable.content })
    .from(importChunksTable)
    .where(eq(importChunksTable.userId, userId))
    .orderBy(sql`${importChunksTable.embedding} <=> ${vectorLiteral}::vector`)
    .limit(limit);
  return rows.map((r) => r.content);
}

export async function answerFromContent(params: {
  question: string;
  chunks: string[];
  subjectContext: string;
}): Promise<RagAnswer> {
  const { question, chunks, subjectContext } = params;

  const chunksBlock = chunks.map((c, i) => `[Chunk ${i + 1}]\n${c}`).join("\n\n");

  const prompt = `You are a study assistant. Answer the user's question ONLY using the provided content chunks below. Do not use any outside knowledge.

Subject context: ${subjectContext}

Content chunks:
${chunksBlock}

Question: ${question}

Rules:
- If the answer is clearly present in the chunks, answer confidently and cite the relevant information.
- If the answer is partially present, answer what you can and note what is missing.
- If the answer is NOT in the chunks at all, respond: "Based on your material, I could not find information about this topic."
- Never hallucinate or invent facts not present in the chunks.
- Frame your answer as "Based on your material, ..."
- Important: Do not reference 'Chunk 1', 'Chunk 2', or any chunk numbers in your answer. Answer naturally and fluently as if reading from a single coherent document. Never say 'based on Chunk X' or 'in Chunk X'.

Respond in json with this exact structure:
{"answer": "<your answer>", "confidence": "<high|medium|low>"}

Use "high" when the answer is directly and completely in the chunks.
Use "medium" when the answer is partially covered or inferred from the chunks.
Use "low" when the information is absent or the answer is "not found".`;

  const { text } = await generateText({
    model: geminiFlash,
    prompt,
  });

  return parseRagResponse(text);
}
