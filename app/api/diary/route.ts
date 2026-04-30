import { NextResponse } from "next/server";
import { z } from "zod";
import { generateDiary, MissingApiKeyError } from "@/lib/gemini";
import {
  buildSystemInstruction,
  buildUserContent,
  DiaryStyleSchema,
  ResponseSchema,
} from "@/lib/diary-prompt";

function isRateLimit(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const e = err as { status?: number; message?: string };
  if (e.status === 429) return true;
  return typeof e.message === "string" && /429|too many requests|quota/i.test(e.message);
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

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

  // Free-tier Gemini caps at 5 RPM. One small retry smooths over the
  // common case where two requests arrive within the same minute window.
  let raw: string;
  try {
    raw = await generateDiary({ systemInstruction, userContent });
  } catch (err) {
    if (err instanceof MissingApiKeyError) {
      return NextResponse.json({ error: "missing_api_key" }, { status: 500 });
    }
    if (isRateLimit(err)) {
      await sleep(2000);
      try {
        raw = await generateDiary({ systemInstruction, userContent });
      } catch (retryErr) {
        if (isRateLimit(retryErr)) {
          return NextResponse.json(
            { error: "rate_limited", message: "잠깐 사용량이 몰려서 응답을 못 가져왔어요. 1분쯤 후 다시 시도해주세요." },
            { status: 429 },
          );
        }
        return NextResponse.json({ error: "upstream_error" }, { status: 502 });
      }
    } else {
      return NextResponse.json({ error: "upstream_error" }, { status: 502 });
    }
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
