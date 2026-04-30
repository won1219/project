import "server-only";
import { z } from "zod";
import type { DiaryStyle } from "@/types/diary";

const STYLE_GUIDE: Record<DiaryStyle, string> = {
  conversational: "일기장에게 말을 거는 듯한 친밀한 어투. 예: '일기장아, 오늘은 ...했어.'",
  narrative: "차분한 1인칭 서술체. 예: '오늘은 ...했다.'",
  list: "각 사건을 짧은 글머리(- 항목)로 나열.",
  emotion: "그날 느낀 감정과 마음의 흐름 중심. 사건은 짧게 언급하고 감정 비중을 늘림.",
  gratitude: "감사한 일 세 가지를 번호 매겨 정리. '감사한 일 세 가지' 헤더로 시작.",
};

export interface PromptArgs {
  input: string;
  today: string; // YYYY-MM-DD
  style: DiaryStyle;
  existingForDates: Record<string, string>;
}

export function buildPrompt(args: PromptArgs): string {
  const { input, today, style, existingForDates } = args;
  const styleGuide = STYLE_GUIDE[style];
  const existingBlock = Object.entries(existingForDates)
    .map(([date, text]) => `- ${date}: ${text}`)
    .join("\n");

  return `당신은 사용자가 자유롭게 말한 일상을 일기로 정리해주는 보조자입니다.

# 오늘 날짜
${today}

# 사용자의 입력
${input}

# 기존에 저장된 일기 (병합 대상이 있다면 자연스럽게 합쳐 주세요)
${existingBlock || "(없음)"}

# 작성 스타일
${style} — ${styleGuide}

# 응답 규칙
- 응답은 반드시 JSON 한 객체. Markdown 코드 펜스 금지.
- 사용자가 단순 인사("안녕", "날씨 어때?")만 한 경우: { "reject": "smalltalk", "message": "<일기에 쓸 만한 일이 있으면 들려주세요>" }
- 사용자가 미래의 일정만 (감정 표현 없이) 적은 경우: { "reject": "future", "message": "<일기는 지난 일을 기록하는 곳이에요>" }
- 그 외에는 { "cards": [{ "date": "<YYYY-MM-DD ISO 형식 필수>", "style": "${style}", "text": "<정리된 일기 본문>" }, ...] }
- "어제", "그저께", "3일에", "지난 화요일" 같은 자연어 날짜는 "오늘 날짜"를 기준으로 ISO YYYY-MM-DD로 변환.
- 입력에 여러 날짜가 섞여 있으면 날짜별 카드를 나누어 cards 배열에 담음.
- "내일 ~ 기대돼/걱정돼/설레" 같이 미래 일에 대한 감정 표현은 오늘 날짜의 카드 하나로 정리 (감정 중심으로).
- 같은 날짜에 기존 일기가 주어지면 새 입력을 자연스럽게 덧붙여 한 본문으로 합치기.
- "text"는 줄바꿈 \\n 허용.`;
}

export const DiaryStyleSchema = z.enum([
  "conversational",
  "narrative",
  "list",
  "emotion",
  "gratitude",
]);

const DateString = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "date must be YYYY-MM-DD");

export const ResponseSchema = z.union([
  z.object({
    reject: z.enum(["smalltalk", "future"]),
    message: z.string().min(1),
  }),
  z.object({
    cards: z
      .array(
        z.object({
          date: DateString,
          style: DiaryStyleSchema,
          text: z.string().min(1),
        }),
      )
      .min(1),
  }),
]);

export type DiaryResponse = z.infer<typeof ResponseSchema>;
