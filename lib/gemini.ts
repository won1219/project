import "server-only";
import { GoogleGenerativeAI } from "@google/generative-ai";

let cached: GoogleGenerativeAI | null = null;

export class MissingApiKeyError extends Error {
  constructor() {
    super("missing_api_key");
    this.name = "MissingApiKeyError";
  }
}

export function getGeminiClient(): GoogleGenerativeAI {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new MissingApiKeyError();
  if (!cached) cached = new GoogleGenerativeAI(key);
  return cached;
}

export async function generateDiary(prompt: string): Promise<string> {
  const client = getGeminiClient();
  const model = client.getGenerativeModel({
    model: "gemini-2.5-flash",
    generationConfig: { responseMimeType: "application/json" },
  });
  const result = await model.generateContent(prompt);
  return result.response.text();
}
