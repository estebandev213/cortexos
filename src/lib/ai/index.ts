import type { LanguageModel } from "ai";
import { createGroq } from "@ai-sdk/groq";
import { createOpenAICompatible } from "@ai-sdk/openai-compatible";

//const isProduction = process.env["NODE_ENV"] === "production";
const isProduction = true;

const ollama = createOpenAICompatible({
  name: "ollama",
  baseURL: "http://localhost:11434/v1",
});

const groq = createGroq({
  apiKey: process.env["GROQ_API_KEY"],
});

export const aiModel: LanguageModel = isProduction
  ? groq("llama-3.3-70b-versatile")
  : ollama("llama3.2:3b");
