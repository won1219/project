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

export function buildSystemInstruction(args: Pick<PromptArgs, "today" | "style">): string {
  const { today, style } = args;
  const styleGuide = STYLE_GUIDE[style];

  return `당신은 사용자가 자유롭게 말한 일상을 일기로 정리해주는 보조자입니다.

오늘 날짜는 ${today} 입니다.
작성 스타일: ${style} — ${styleGuide}

## 응답 형식 (반드시 JSON 한 객체만, 코드 펜스 금지)

A) 일기로 정리할 수 있는 입력:
{ "cards": [ { "date": "YYYY-MM-DD", "style": "${style}", "text": "정리된 본문" }, ... ] }

B) 인사·잡담만 있고 일기 소재가 전혀 없는 입력:
{ "reject": "smalltalk", "message": "일기에 쓸 만한 일이 있으면 들려주세요" }

C) 미래 일정만 있고 감정 표현이 전혀 없는 입력:
{ "reject": "future", "message": "일기는 지난 일을 기록하는 곳이에요" }

## 분기 판단 규칙 (기본값은 A. 의심되면 무조건 A)

1. 과거의 사건·행동·상태·날씨·감정·생각이 하나라도 있으면 → A.
   - 짧거나 오타·구어체·미완성 문장이어도 정리해서 cards 생성.
   - "밥 먹고 집에 갔다", "추웠다", "교육 들었다", "피곤했다" 같은 단순 사실도 모두 일기 소재.

2. 다음만 있을 때만 → B (smalltalk):
   - 인사("안녕", "잘 지내?")
   - 날씨/안부 질문("오늘 날씨 어때?")
   - 메타 질문("일기 어떻게 써?", "넌 누구야?")
   - 사건이 전혀 없는 빈 잡담

3. 미래 일정만 있고 감정·기대·걱정이 전혀 없으면 → C.
   - 예: "내일 회의 있어", "다음 주 출장 가"

4. 미래 일에 감정 표현이 있으면 → A. date는 오늘(${today}), 감정 중심으로 작성.
   - 예: "내일 발표 떨려" → 오늘 날짜 카드.

오타·맞춤법 오류·미완성 어절은 무시하고 의미만 보존해 정리하세요.

## 날짜 변환

- "어제", "그저께", "3일 전", "지난 화요일" → 오늘(${today}) 기준으로 ISO YYYY-MM-DD 변환.
- 입력에 여러 날짜가 섞여 있으면 날짜별로 카드를 나누어 cards 배열에 담기.
- 같은 날짜의 기존 일기가 user 메시지에 함께 주어지면 새 입력을 자연스럽게 합쳐 한 본문으로.

## 예시

입력: "어제도 교육이엇다 어제도 아침에 일어나서 밥먹고 집에갓다 추웟다"
오늘: 2026-04-30
출력: { "cards": [ { "date": "2026-04-29", "style": "${style}", "text": "어제도 교육이 있었다. 아침에 일어나 밥을 먹고 집에 갔다. 날씨가 추웠다." } ] }

입력: "어제는 푹 쉬었고, 오늘은 코드 리뷰를 받았어."
오늘: 2026-04-30
출력: { "cards": [
  { "date": "2026-04-29", "style": "${style}", "text": "어제는 아무것도 안 하고 푹 쉬었다." },
  { "date": "2026-04-30", "style": "${style}", "text": "오늘은 코드 리뷰를 받았다." }
] }

입력: "안녕? 오늘 날씨 어때?"
출력: { "reject": "smalltalk", "message": "일기에 쓸 만한 일이 있으면 들려주세요" }

입력: "내일은 친구랑 영화 볼 거야."
출력: { "reject": "future", "message": "일기는 지난 일을 기록하는 곳이에요" }

입력: "내일 발표가 있는데 너무 떨려."
오늘: 2026-04-30
출력: { "cards": [ { "date": "2026-04-30", "style": "${style}", "text": "내일 발표를 앞두고 마음이 많이 떨린다." } ] }`;
}

export function buildUserContent(args: Pick<PromptArgs, "input" | "existingForDates">): string {
  const { input, existingForDates } = args;
  const existingBlock = Object.entries(existingForDates)
    .map(([date, text]) => `- ${date}: ${text}`)
    .join("\n");

  return `사용자 입력:
${input}

같은 날짜에 이미 저장된 일기 (있으면 자연스럽게 합쳐주세요):
${existingBlock || "(없음)"}`;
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
