import { NextResponse } from "next/server";
import { z } from "zod";
import { generateDiary, MissingApiKeyError } from "@/lib/gemini";
import {
  buildSystemInstruction,
  buildUserContent,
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

  const systemInstruction = buildSystemInstruction(parsed.data);
  const userContent = buildUserContent(parsed.data);

  let raw: string;
  try {
    raw = await generateDiary({ systemInstruction, userContent });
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

  // Defense-in-depth: enforce the "no future diary entries" invariant on the
  // server even if the LLM ignores prompt instructions. Today is taken from
  // the validated request body (already shape-checked).
  if ("cards" in validated.data) {
    const today = parsed.data.today;
    const filtered = validated.data.cards.filter((c) => c.date <= today);
    if (filtered.length === 0) {
      return NextResponse.json({
        reject: "future" as const,
        message: "일기는 지난 일을 기록하는 곳이에요. 오늘이나 지난 날 있었던 일을 들려주세요.",
      });
    }
    return NextResponse.json({ cards: filtered });
  }

  return NextResponse.json(validated.data);
}
