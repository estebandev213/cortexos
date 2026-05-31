import type { LanguageModel } from "ai";
import { createGroq } from "@ai-sdk/groq";
import { createOllama } from "ollama-ai-provider";

const isProduction = process.env["NODE_ENV"] === "production";

const ollama = createOllama({
  baseURL: "http://localhost:11434/api",
});

const groq = createGroq({
  apiKey: process.env["GROQ_API_KEY"],
});

export const geminiFlash: LanguageModel = isProduction
  ? groq("mixtral-8x7b-32768")
  : (ollama("llama3.2:3b") as unknown as LanguageModel);
