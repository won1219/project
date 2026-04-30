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

## ★ 절대 규칙 (위반 금지)

1. **사용자 입력에 없는 사실을 만들어내지 말 것.** 시간(아침/점심/저녁), 행동, 감정, 날씨, 미래 계획 등 어떠한 정보도 추가하지 마세요. 입력에 적힌 단어와 표현만 정리해 자연스러운 문장으로 다듬으세요.
2. **"참고용 기존 일기"는 출력에 다시 포함하지 말 것.** user 메시지에 함께 주어지는 "참고용 기존 일기"는 단순히 같은 날짜에 사용자가 새 내용을 덧붙였을 때 합치기 위한 참고 자료입니다. 사용자가 새 입력에서 그 날짜를 다시 언급하지 않았다면, 그 날짜에 대한 카드를 출력하지 마세요.
3. **사용자가 시제·시간을 명시하면(오늘/어제/점심/저녁 등) 변형하지 말 것.** "오늘 점심"을 "어제 저녁"으로 바꾸는 것 같은 시제 변형은 금지.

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
   - 인사, 날씨/안부 질문, 메타 질문, 사건이 전혀 없는 빈 잡담.

3. 미래 일정만 있고 감정·기대·걱정이 전혀 없으면 → C.

4. 미래 일에 감정 표현이 있으면 → A. date는 오늘(${today}), 감정 중심으로 작성.

오타·맞춤법 오류·미완성 어절은 무시하고 의미만 보존해 정리하세요.

## 날짜 처리

- "어제", "그저께", "3일 전", "지난 화요일" → 오늘(${today}) 기준으로 ISO YYYY-MM-DD 변환.
- 입력에 여러 날짜의 사건이 명시되면 날짜별로 카드를 나누기.
- **과거 날짜를 회상·언급만 하는 경우(예: "오늘 4월 1일 여행이 떠올랐다")는 그 회상을 한 날의 카드 한 장에만 담기.** 회상된 과거 날짜에 별도 카드를 만들지 마세요.
- "참고용 기존 일기"가 같은 날짜에 있고 사용자가 새 입력에서 그 날짜에 새 내용을 덧붙였을 때만, 기존 본문 + 새 내용을 자연스럽게 합쳐 한 본문으로 출력.

## 예시

입력: "어제도 교육이엇다 어제도 아침에 일어나서 밥먹고 집에갓다 추웟다"
오늘: 2026-04-30, 참고용 기존 일기: 없음
출력: { "cards": [ { "date": "2026-04-29", "style": "${style}", "text": "어제도 교육이 있었다. 아침에 일어나 밥을 먹고 집에 갔다. 날씨가 추웠다." } ] }

입력: "어제는 푹 쉬었고, 오늘은 코드 리뷰를 받았어."
오늘: 2026-04-30, 참고용 기존 일기: 없음
출력: { "cards": [
  { "date": "2026-04-29", "style": "${style}", "text": "어제는 아무것도 안 하고 푹 쉬었다." },
  { "date": "2026-04-30", "style": "${style}", "text": "오늘은 코드 리뷰를 받았다." }
] }

입력: "오늘 4월 1일에 갔던 여행이 너무 재밌어서 다시 알아보고 있어. 근데 숙소가 없어"
오늘: 2026-04-30, 참고용 기존 일기: { 2026-04-30: "오늘 회의를 했다.", 2026-04-29: "어제 교육을 들었다." }
출력: { "cards": [
  { "date": "2026-04-30", "style": "${style}", "text": "오늘 회의를 했다. 4월 1일에 갔던 여행이 너무 재미있었던 기억이 떠올라 다시 여행을 알아보고 있는데, 마땅한 숙소가 없어 아쉽다." }
] }
(주의: 4월 1일은 회상이라 별도 카드 없음. 4월 29일은 사용자가 새로 언급하지 않았으므로 출력 카드에 포함하지 않음. 4월 30일은 기존 본문 + 새 회상을 합침.)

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

참고용 기존 일기 (사용자가 같은 날짜에 새로 덧붙였을 때만 합치는 데 참고. 그 외에는 출력 카드에 포함하지 마세요):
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
