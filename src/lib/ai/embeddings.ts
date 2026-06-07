import { CohereClient } from "cohere-ai";

const cohere = new CohereClient({ token: process.env["COHERE_API_KEY"] });

export async function embedText(text: string): Promise<number[]> {
  const response = await cohere.embed({
    texts: [text],
    model: "embed-multilingual-v3.0",
    inputType: "search_document",
    embeddingTypes: ["float"],
  });
  const vectors = (response.embeddings as { float?: number[][] }).float;
  if (!vectors || vectors.length === 0) {
    throw new Error("Empty embeddings response from Cohere");
  }
  return vectors[0]!;
}

export async function embedQuery(text: string): Promise<number[]> {
  const response = await cohere.embed({
    texts: [text],
    model: "embed-multilingual-v3.0",
    inputType: "search_query",
    embeddingTypes: ["float"],
  });
  const vectors = (response.embeddings as { float?: number[][] }).float;
  if (!vectors || vectors.length === 0) {
    throw new Error("Empty embeddings response from Cohere");
  }
  return vectors[0]!;
}
