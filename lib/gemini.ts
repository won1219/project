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

export async function generateDiary(args: {
  systemInstruction: string;
  userContent: string;
}): Promise<string> {
  const client = getGeminiClient();
  const model = client.getGenerativeModel({
    model: "gemini-3.1-flash-lite-preview",
    systemInstruction: args.systemInstruction,
    generationConfig: {
      responseMimeType: "application/json",
      temperature: 0.4,
    },
  });
  const result = await model.generateContent(args.userContent);
  return result.response.text();
}
