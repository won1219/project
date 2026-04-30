import { NextResponse } from "next/server";
import { z } from "zod";
import { generateDiary, MissingApiKeyError } from "@/lib/gemini";
import {
  buildPrompt,
  DiaryStyleSchema,
  ResponseSchema,
} from "@/lib/diary-prompt";

const RequestSchema = z.object({
  input: z.string().min(1),
  today: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  style: DiaryStyleSchema,
  existingForDates: z.record(z.string(), z.string()).default({}),
});

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }

  const parsed = RequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "invalid_request" }, { status: 400 });
  }

  const prompt = buildPrompt(parsed.data);

  let raw: string;
  try {
    raw = await generateDiary(prompt);
  } catch (err) {
    if (err instanceof MissingApiKeyError) {
      return NextResponse.json({ error: "missing_api_key" }, { status: 500 });
    }
    return NextResponse.json({ error: "upstream_error" }, { status: 502 });
  }

  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: "invalid_response" }, { status: 500 });
  }

  const validated = ResponseSchema.safeParse(json);
  if (!validated.success) {
    return NextResponse.json({ error: "invalid_response" }, { status: 500 });
  }

  return NextResponse.json(validated.data);
}
