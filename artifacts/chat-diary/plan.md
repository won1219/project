# Chat Diary 구현 계획

## 아키텍처 결정

| 결정 | 선택 | 이유 |
|---|---|---|
| LLM SDK | `@google/generative-ai` (직접) | 단일 프로바이더, 스트리밍 불필요(JSON 응답), 의존성 최소. Vercel AI SDK는 추후 멀티 프로바이더로 확장 시 도입. |
| API 호출 경로 | Next.js Route Handler `app/api/diary/route.ts` (POST) | 서버 환경변수 `GEMINI_API_KEY` 보호. 클라이언트→/api/diary→Gemini. |
| 서버 전용 모듈 보호 | `lib/gemini.ts`와 `lib/diary-prompt.ts` 상단에 `import "server-only"` | Next.js의 `server-only` 패키지가 클라이언트 번들 진입 시 빌드를 즉시 실패시켜 API 키 노출을 구조적으로 차단 (실수 import 방지). |
| 응답 형식 | 한 번에 JSON 반환 (`{ reject? , cards? , message? }`) | 미리보기는 즉시 카드 N개로 렌더. 스트리밍 가치 낮음. |
| 날짜 라이브러리 | `date-fns` + `date-fns/locale/ko` | 한국어 포맷 지원, tree-shakable, parse는 LLM 담당이라 사용량 적음. |
| 시간(Today) 주입 | `lib/clock.ts`의 `now()` 함수 + Vitest에서 mock | 테스트에서 "2026-04-30" 고정 가능. 운영은 `Date()` 위임. |
| 상태 관리 | React `useState` + `useEffect`로 localStorage 동기화 | 단일 사용자, 단일 페이지. Zustand/Redux 과대 설계. |
| Storage 추상화 | `lib/storage.ts` 얇은 어댑터 (load/save/remove) | localStorage 직접 호출 산재 방지, 테스트 시 모킹 단일 지점. |
| 응답 검증 | Zod 스키마로 Gemini 응답 파싱 | LLM 비결정성에 대한 방어. 형식 어긋나면 reject. |
| 컴포넌트 라이브러리 | shadcn (radix-nova) — Button, Card, Dialog, AlertDialog, Sheet(추가), RadioGroup(추가), Badge | `.claude/rules/shadcn-guard.md` 준수. Sheet/RadioGroup은 첫 사용 Task에서 `npx shadcn@latest add`. |
| 확인 다이얼로그 (Reset / Delete) | 별도 `ConfirmDialog` 컴포넌트 추출 없이 각 Task에서 shadcn `AlertDialog` 직접 사용 | 사용처가 2곳뿐(T15 삭제, T17 초기화)이고 props가 다르므로 추상화 비용 > 이득. 디자인 핸드오프의 `ConfirmDialog`는 React 데모용 추출이었으며 본 구현에서는 인라인 처리. |
| 스타일/색상 | semantic token (`bg-primary`, `text-muted-foreground`) | shadcn-guard 준수, 디자인 핸드오프의 lime accent는 V2. MVP는 기본 팔레트. |
| 데이터 검증 경계 | API Route 입출력만 (zod), 클라이언트 폼 유효성은 최소 | 내부 신뢰. 외부 경계만 검증. |

## 인프라 리소스

| 리소스 | 유형 | 선언 위치 | 생성 Task |
|---|---|---|---|
| `GEMINI_API_KEY` | Env var (서버) | `.env.local` (gitignore), `.env.example` (커밋) | T3 |

## 데이터 모델

### Diary
- `text` (string, required) — 일기 본문
- `style` (DiaryStyle, required) — 작성 시점의 스타일

### DiaryStyle
- `"conversational" | "narrative" | "list" | "emotion" | "gratitude"`

### ChatMessage
- `id` (string)
- `role` (`"user" | "ai"`)
- `kind` (`"welcome" | "user" | "preview" | "info" | "error" | "thinking"`)
- `text` (string, optional — kind에 따라)
- `date` (ISO string, optional — preview만)
- `style` (DiaryStyle, optional — preview만)
- `sourceText` (string, optional — preview의 원본 입력 추적)

### Settings
- `style` (DiaryStyle) — 기본 `"narrative"`

### LocalStorage Keys
- `chatdiary:diaries` → `Record<YYYY-MM-DD, Diary>`
- `chatdiary:chat` → `ChatMessage[]`
- `chatdiary:settings` → `Settings`

## 필요 스킬

| 스킬 | 적용 Task | 용도 |
|---|---|---|
| shadcn | T4, T5, T7, T8, T13, T14, T15, T16, T18 | 컴포넌트 추가/사용 규약, Sheet·RadioGroup 설치, 폼·아이콘·overlay 패턴 |
| next-best-practices | T3, T4, T9 | RSC vs `"use client"` 경계, Route Handler, 환경변수 |
| vercel-react-best-practices | T7, T8, T9 | useEffect/state 패턴, 메시지 리스트 렌더 최적화 |

## 영향 받는 파일

| 파일 경로 | 변경 유형 | 관련 Task |
|---|---|---|
| `types/diary.ts` | New | T1 |
| `lib/storage.ts` + `.test.ts` | New | T1 |
| `lib/streak.ts` + `.test.ts` | New | T1 |
| `lib/clock.ts` + `.test.ts` | New | T2 |
| `lib/date.ts` + `.test.ts` | New | T2 |
| `lib/gemini.ts` | New | T3 |
| `lib/diary-prompt.ts` | New | T3, T10 |
| `app/api/diary/route.ts` + `.test.ts` | New | T3, T10, T11 |
| `app/page.tsx` | Modify | T4, T9, T13, T16, T17, T18 |
| `app/layout.tsx` | Modify | T4 (metadata) |
| `components/chat-diary/Topbar.tsx` + test | New | T4 |
| `components/chat-diary/SidebarStats.tsx` + test | New | T4 |
| `components/chat-diary/SidebarStyleCard.tsx` + test | New | T4 |
| `components/chat-diary/ChatHeader.tsx` + test | New | T4 |
| `components/chat-diary/Calendar.tsx` + test | New | T5 |
| `components/chat-diary/Composer.tsx` + test | New | T6 |
| `components/chat-diary/MessageList.tsx` + test | New | T7 |
| `components/chat-diary/bubbles/*.tsx` + tests | New | T7, T8 |
| `hooks/useChatDiary.ts` + test | New | T9, T11, T12, T17 |
| `components/chat-diary/DiaryDetail.tsx` + test | New | T13, T14, T15 |
| `components/chat-diary/Settings.tsx` + test | New | T16 |
| `components/chat-diary/MobileDrawer.tsx` + test | New | T18 |
| `components/ui/sheet.tsx` | New (shadcn add) | T18 |
| `components/ui/radio-group.tsx` | New (shadcn add) | T16 |
| `e2e/chat-diary.spec.ts` | New | T19 |
| `.env.example` | New | T3 |
| `package.json` | Modify (add `@google/generative-ai`, `date-fns`, `zod`) | T1, T2, T3 |

`components/component-example.tsx`, `components/example.tsx`는 데모용이므로 보존하되 사용하지 않음. `app/page.tsx`는 새 구현으로 교체.

## Tasks

### Task 1: 도메인 타입 + localStorage 어댑터 + streak 계산

- **담당 시나리오**: Invariant "통계 계산", "데이터 격리/프라이버시" 부분
- **크기**: M (4 파일)
- **의존성**: None
- **참조**:
  - `artifacts/chat-diary/spec.md` — 불변 규칙 통계
- **구현 대상**:
  - `types/diary.ts`
  - `lib/storage.ts` + `lib/storage.test.ts`
  - `lib/streak.ts` + `lib/streak.test.ts` — **`calculateStreak(diaries, now: Date)` 순수 함수 시그니처. 내부에서 `new Date()` 직접 호출 금지** (clock 주입은 호출부 책임)
  - `package.json` (zod 추가)
- **수용 기준**:
  - [ ] 일기 저장 → 같은 키로 불러오면 동일한 객체가 돌아온다
  - [ ] 일기 삭제 → 해당 키가 사라진다
  - [ ] 채팅·설정도 같은 패턴으로 round-trip된다
  - [ ] 오늘 일기 없음 → streak = 0
  - [ ] 오늘만 있음 → streak = 1
  - [ ] 오늘부터 어제·그저께 연속 → streak = 3
  - [ ] 오늘 ❌, 어제 ✅ → streak = 0 (오늘 미작성 시 리셋)
  - [ ] 일기가 0건일 때도 안전 (예외 없음)
- **검증**: `bun run test -- storage streak`

---

### Task 2: 날짜 유틸 + Clock 주입

- **담당 시나리오**: Invariant "날짜 기준" + S2/S4의 날짜 라벨 표기
- **크기**: S (2 파일)
- **의존성**: None
- **참조**: 없음
- **구현 대상**:
  - `lib/clock.ts` + `lib/clock.test.ts`
  - `lib/date.ts` + `lib/date.test.ts`
  - `package.json` (date-fns 추가)
- **수용 기준**:
  - [ ] `now()`는 기본적으로 현재 `Date`를 반환한다
  - [ ] 테스트에서 `now`를 mock하면 `2026-04-30`으로 고정 가능하다
  - [ ] `fmtKey(d)` → `"2026-04-30"`
  - [ ] `fmtKor(d)` → `"4월 30일"`
  - [ ] `fmtKorFull(d)` → `"2026년 4월 30일 (목)"`
  - [ ] `addDays(today, -2)`는 4월 28일을 반환한다
- **검증**: `bun run test -- clock date`

---

### Task 3: Gemini 클라이언트 + Route Handler 골격

- **담당 시나리오**: Invariant "응답 상태 시각화"의 서버측 + S2 happy path 처리 토대
- **크기**: M (4 파일)
- **의존성**: T1 (DiaryStyle), T2 (clock for prompt context)
- **참조**:
  - `next-best-practices` — Route Handlers, env vars
  - https://ai.google.dev/gemini-api/docs/get-started/tutorial?lang=node
- **구현 대상**:
  - `lib/gemini.ts` (서버 전용 — 파일 상단 `import "server-only"` 필수)
  - `lib/diary-prompt.ts` (시스템 프롬프트 빌더 + Zod 응답 스키마, 마찬가지로 `import "server-only"`)
  - `app/api/diary/route.ts` + `__tests__/route.test.ts`
  - `.env.example` (`GEMINI_API_KEY=`)
  - `package.json` (`@google/generative-ai`, `server-only` 추가)
- **수용 기준**:
  - [ ] POST `/api/diary` `{ input: "오늘 회의 발표했어", today: "2026-04-30", style: "narrative", existingForDates: {} }` → `200 { cards: [{ date: "2026-04-30", style: "narrative", text: <string> }] }` (Gemini를 mock한 단위 테스트)
  - [ ] LLM 응답이 Zod 스키마와 어긋나면 `500 { error: "invalid_response" }`로 실패한다
  - [ ] `GEMINI_API_KEY` 미설정 시 `500 { error: "missing_api_key" }`
- **검증**: `bun run test -- api/diary` (Gemini SDK는 vi.mock으로 모킹)

---

### Checkpoint: T1-T3 이후
- [ ] 모든 테스트 통과: `bun run test`
- [ ] 빌드 성공: `bun run build`
- [ ] `lib/`와 API 라우트가 단위 테스트 수준에서 안정 동작 (UI 미연결)
- [ ] **자연어 날짜 평가 (가장 위험한 가정 조기 검증)**: `scripts/eval-date-parse.ts` 작성 — 실제 `GEMINI_API_KEY`로 `/api/diary`를 한국어 날짜 표현 10-15개("어제", "그저께", "3일에", "지난 화요일", "이틀 전", "내일", "다음 주", "어제 오후" 등)로 호출해 응답 카드의 `date`가 기대 ISO와 일치하는지 측정. 통과율 ≥ 80% 미달 시 plan을 보류하고 프롬프트·모델 재검토. 결과는 `artifacts/chat-diary/evidence/date-parse-eval.md`에 표로 기록.

---

### Task 4: 메인 레이아웃 + 빈 상태 환영 (S1)

- **담당 시나리오**: Scenario 1 (full)
- **크기**: M (5 파일)
- **의존성**: T1 (storage, streak), T2 (date, clock)
- **참조**:
  - `shadcn` — Button, Card, Badge 사용 패턴
  - `next-best-practices` — `"use client"` 경계
  - `.claude/rules/shadcn-guard.md`
- **구현 대상**:
  - `app/page.tsx` (`"use client"`, 컴포넌트 조립)
  - `app/layout.tsx` (metadata: "Chat Diary — 말하면 일기가 되는 곳")
  - `components/chat-diary/Topbar.tsx` + test
  - `components/chat-diary/SidebarStats.tsx` + test
  - `components/chat-diary/SidebarStyleCard.tsx` + test
  - `components/chat-diary/ChatHeader.tsx` + test
- **수용 기준**:
  - [ ] 빈 상태 첫 진입 시 채팅 영역에 "안녕하세요! 오늘 있었던 일을 편하게 들려주세요" 텍스트가 보인다
  - [ ] Topbar에 "Chat Diary" 브랜드, [대화 초기화] 버튼, [⚙] 버튼이 보인다
  - [ ] SidebarStats가 "기록한 날 0일", "연속 기록 0일"을 표시한다
  - [ ] SidebarStyleCard가 "서술식"과 [변경] 링크를 표시한다
  - [ ] ChatHeader가 오늘 날짜(`2026년 4월 30일 (목)`)와 "서술식으로 정리 중" 칩을 표시한다
- **검증**: `bun run test -- chat-diary`, `bun run build`

---

### Task 5: Calendar 컴포넌트 (월 표시 + 점 + 오늘 강조 + 범례)

- **담당 시나리오**: Scenario 1 (calendar empty), 2/4/5/13의 점 갱신 토대
- **크기**: M (1 컴포넌트 + 1 테스트)
- **의존성**: T1, T2
- **참조**:
  - `shadcn` — semantic colors, layout
  - 디자인 핸드오프 `references/design_handoff_chat_diary/components.jsx` Calendar 구현 (구조 참고)
- **구현 대상**:
  - `components/chat-diary/Calendar.tsx` + test — **`today: Date`를 prop으로 주입받는다**. 내부에서 `new Date()` 직접 호출 금지 (테스트에서 결정적 강조 검증을 위해)
- **수용 기준**:
  - [ ] `diaries={}` props로 렌더 시 어떤 셀에도 점이 없다
  - [ ] `diaries={"2026-04-28": {...}}` props로 렌더 시 4월 28일 셀에만 점이 보인다
  - [ ] 오늘(2026-04-30) 셀은 다른 시각 강조(테두리 또는 배경)로 표시된다
  - [ ] 이전 달/다음 달 버튼 클릭 시 표시 월이 바뀐다
  - [ ] 모든 셀(점 유무 무관)이 클릭 가능하며 `onSelect(date)`가 호출된다 — 점 없는 날짜는 빈 모달로 분기 (T13)
  - [ ] 하단 범례에 "● 일기 있음" 표시와 우측에 "N일 작성"이 함께 표시된다 (디자인 핸드오프와 같은 좌우 분할 레이아웃)
- **검증**: `bun run test -- Calendar`

---

### Task 6: Composer (Textarea + 전송 + 입력 힌트 칩)

- **담당 시나리오**: Scenario 18 (full), Scenario 2의 입력 부분
- **크기**: S (1 컴포넌트 + 1 테스트)
- **의존성**: None
- **참조**: `shadcn` — Textarea, Button
- **구현 대상**:
  - `components/chat-diary/Composer.tsx` + test
- **수용 기준**:
  - [ ] textarea에 텍스트 입력 → Enter → `onSend(text)` 호출되고 textarea가 비워진다
  - [ ] Shift+Enter → 줄바꿈만 되고 onSend는 호출되지 않는다
  - [ ] 빈 입력으로 Enter → onSend 호출되지 않는다
  - [ ] 힌트 칩 3개("어제 도서관에서…", "오늘 회의 발표…", "내일 일이 기대돼…")가 보인다
  - [ ] 힌트 칩 클릭 → textarea에 미리 정의된 예시 문장이 채워진다 (자동 전송 X)
- **검증**: `bun run test -- Composer`

---

### Task 7: MessageList + 메시지 버블 종류 (Welcome / User / Info / Thinking / Error)

- **담당 시나리오**: S1 환영, S8/S9 안내, S17 에러, "응답 상태 시각화" 불변 규칙
- **크기**: M (5 파일)
- **의존성**: T1 (ChatMessage)
- **참조**: `shadcn` — Card, semantic colors. `vercel-react-best-practices` — list 렌더링 + scroll
- **구현 대상**:
  - `components/chat-diary/MessageList.tsx` + test
  - `components/chat-diary/bubbles/WelcomeBubble.tsx` + test
  - `components/chat-diary/bubbles/UserBubble.tsx` + test
  - `components/chat-diary/bubbles/InfoBubble.tsx` + test
  - `components/chat-diary/bubbles/ThinkingBubble.tsx` + test
  - `components/chat-diary/bubbles/ErrorBubble.tsx` + test
- **수용 기준**:
  - [ ] `kind: "welcome"` → 환영 텍스트와 힌트 보조 텍스트가 표시된다 (보조 텍스트에 "Enter를 누르면 일기 카드를 미리 보여드려요. 마음에 들면 [저장하기]를 눌러주세요." 류의 첫 사용자 안내 마이크로카피 포함)
  - [ ] `kind: "user"` → 사용자 입력 텍스트가 우측 정렬로 표시된다
  - [ ] `kind: "info"` → 점선 테두리 안내 메시지가 표시된다
  - [ ] `kind: "thinking"` → "일기로 정리 중…" 텍스트와 도트 인디케이터가 표시된다
  - [ ] `kind: "error"` → 에러 강조 색상으로 메시지와 "잠시 후 다시 시도해주세요" 보조 문구가 표시된다
  - [ ] 메시지 추가 시 컨테이너가 자동으로 맨 아래로 스크롤된다
- **검증**: `bun run test -- MessageList Bubble`

---

### Task 8: PreviewBubble + 저장하기 / 다시 써줘 / 저장됨 태그

- **담당 시나리오**: S2/S6의 미리보기 카드 동작, S5의 다중 카드 토대
- **크기**: S (1 + 1 테스트)
- **의존성**: T1, T7 (MessageList 통합)
- **참조**: `shadcn` — Card, Button
- **구현 대상**:
  - `components/chat-diary/bubbles/PreviewBubble.tsx` + test
- **수용 기준**:
  - [ ] preview 메시지 → "4월 30일 일기" 라벨 + 본문 텍스트 + [저장하기] [다시 써줘] 버튼이 보인다
  - [ ] [저장하기] 클릭 → `onSave(message)` 호출
  - [ ] [다시 써줘] 클릭 → `onRegenerate(message)` 호출
  - [ ] `saved` prop이 true로 바뀌면 [저장하기]/[다시 써줘] 버튼 자리에 "저장됨 · 달력에서 확인하세요" 태그가 표시된다
  - [ ] `saved` 상태는 메시지 ID 단위로 독립적이다 — MessageList에 같은 시점의 PreviewBubble이 N개 있을 때 그중 일부만 `saved=true`로 바꿔도 나머지 카드는 [저장하기]/[다시 써줘] 버튼을 그대로 노출한다 (S5 독립 저장 보장)
- **검증**: `bun run test -- PreviewBubble`

---

### Checkpoint: T4-T8 이후
- [ ] 모든 테스트 통과
- [ ] 빌드 성공
- [ ] http://localhost:3000 에서 빈 상태가 디자인 핸드오프 구조대로 렌더된다 (Topbar / Sidebar / ChatHeader / WelcomeBubble / Composer / Calendar)
- [ ] 컴포넌트는 떠 있지만 입력→AI 흐름은 아직 연결되지 않은 상태

---

### Task 9: 채팅 흐름 통합 (input → API → preview → save → 달력·통계 갱신)

- **담당 시나리오**: Scenario 2 (full), Scenario 6 (full)
- **크기**: M (3 파일)
- **의존성**: T3, T4, T5, T6, T7, T8
- **참조**:
  - `next-best-practices` — fetch 클라이언트 사용
  - `vercel-react-best-practices` — useReducer/useState 흐름
- **구현 대상**:
  - `hooks/useChatDiary.ts` + test (메시지 큐, send, save, regenerate 액션)
  - `app/page.tsx` (Modify — 훅과 컴포넌트 연결)
  - 테스트는 `vi.stubGlobal("fetch", ...)`로 fetch를 모킹하되 **호출 URL과 method를 단언**한다 (잘못된 엔드포인트 호출 시 테스트 실패 보장)
- **수용 기준**:
  - [ ] 입력 후 Enter → 사용자 버블이 즉시 추가되고 textarea가 비워진다
  - [ ] mock fetch가 정확히 `POST /api/diary`로 호출됨 (URL·method 단언)
  - [ ] 사용자 버블 직후 thinking 버블이 나타난다 (응답 도착 전)
  - [ ] thinking 중에는 Composer의 [전송] 버튼이 disabled 상태이며 Enter도 무시된다 (중복 전송 방지)
  - [ ] mock API 응답 도착 → thinking 버블이 PreviewBubble로 교체된다
  - [ ] PreviewBubble [저장하기] → 달력의 해당 날짜 셀에 점이 나타나고, SidebarStats "기록한 날"이 +1, streak이 +1 (오늘이면)
  - [ ] PreviewBubble [저장하기] → 카드는 "저장됨" 태그로 바뀐다
  - [ ] [다시 써줘] → 같은 카드 자리에 새 본문(mock된 다른 응답)이 표시된다
- **검증**: `bun run test -- useChatDiary page`, `bun run build`

---

### Task 10: 자연어 날짜 파싱 + 미래 거절 + 비일기 재유도 (프롬프트·Zod 강화)

- **담당 시나리오**: Scenario 4, 5, 7, 8, 9
- **크기**: M (2 파일)
- **의존성**: T3, T9
- **참조**: `lib/diary-prompt.ts` (T3에서 만든 프롬프트 빌더)
- **구현 대상**:
  - `lib/diary-prompt.ts` (Modify — 시스템 프롬프트에 오늘 날짜·스타일·기존 일기 컨텍스트 + 응답 스키마 강화)
  - `app/api/diary/route.test.ts` (Modify — 시나리오별 케이스 추가)
- **수용 기준**:
  - [ ] Zod 스키마의 `date` 필드가 `^\d{4}-\d{2}-\d{2}$` 정규식으로 강제된다 (LLM이 "어제" 같은 자연어를 그대로 반환하면 검증 실패)
  - [ ] 시스템 프롬프트에 "응답의 date는 반드시 ISO `YYYY-MM-DD` 형식" 명시
  - [ ] mock된 Gemini 응답이 `cards: [{ date: "2026-04-29", ... }]`이면 라우트가 그대로 통과
  - [ ] mock된 Gemini 응답이 `cards: [{ date: "2026-04-28" }, { date: "2026-04-29" }, { date: "2026-04-30" }]`이면 카드 3개를 그대로 반환
  - [ ] mock된 Gemini 응답의 date 필드가 `"4월 29일"` 또는 잘못된 형식이면 `500 { error: "invalid_response" }`로 실패한다 (페이지에서 ErrorBubble로 표시)
  - [ ] mock된 Gemini 응답이 `{ reject: "future", message: "..." }`이면 라우트가 `200 { reject: "future", message }` 그대로 반환 (S8)
  - [ ] mock된 Gemini 응답이 `{ reject: "smalltalk", message: "..." }`이면 라우트가 같은 형태 반환 (S9)
  - [ ] "내일 기대돼" 류는 cards에 오늘(2026-04-30) 한 건이 들어오는 것을 시뮬레이션 가능 (S7)
  - [ ] 페이지 통합: reject 응답 → InfoBubble 1건이 채팅에 추가되고 미리보기 카드 없음
- **검증**: `bun run test -- api/diary useChatDiary`

---

### Task 11: 같은 날 일기 누적 병합

- **담당 시나리오**: Scenario 3 (full)
- **크기**: S (2 파일)
- **의존성**: T9, T10
- **참조**: `lib/diary-prompt.ts` (existing 컨텍스트 주입)
- **구현 대상**:
  - `hooks/useChatDiary.ts` (Modify — send 시 해당 날짜 기존 일기를 `existingForDates`에 포함)
  - `lib/diary-prompt.ts` (Modify — existing 일기를 프롬프트에 합쳐 LLM이 병합 텍스트 생성)
- **수용 기준**:
  - [ ] 오늘 일기 저장된 상태에서 추가 입력 → mock API에 `existingForDates["2026-04-30"]`가 포함되어 호출된다
  - [ ] mock 응답이 병합 텍스트(기존+신규 포함)면 미리보기에 그대로 보인다
  - [ ] 병합 미리보기 [저장하기] → 달력 점은 그대로 1개, 통계 변동 없음, 일기 본문은 병합 텍스트로 교체된다
- **검증**: `bun run test -- useChatDiary`

---

### Task 12: API 실패 처리 (Thinking → ErrorBubble)

- **담당 시나리오**: Scenario 17 (full)
- **크기**: S (1 파일)
- **의존성**: T9
- **참조**: 없음
- **구현 대상**:
  - `hooks/useChatDiary.ts` (Modify — fetch reject/throw 시 thinking 버블을 error 버블로 교체)
- **수용 기준**:
  - [ ] mock fetch가 throw → thinking 버블이 ErrorBubble로 교체된다
  - [ ] ErrorBubble 등장 후에도 입력창은 비활성되지 않고 다시 입력 가능하다
  - [ ] 달력에는 변화가 없다
- **검증**: `bun run test -- useChatDiary`

---

### Checkpoint: T9-T12 이후
- [ ] 모든 테스트 통과
- [ ] 빌드 성공
- [ ] (실제 Gemini 키 보유 시) 브라우저에서 Scenario 1, 2, 3, 4, 5, 7, 8, 9, 17이 end-to-end로 동작 — Browser MCP로 핵심 흐름 1개 검증, 증거 `artifacts/chat-diary/evidence/checkpoint-2.png`
- [ ] **주의**: 채팅 영속성은 T17에서 추가됨 — 이 체크포인트 시점에는 새로고침 시 채팅이 초기화되는 것이 정상

---

### Task 13: DiaryDetail 모달 — 조회 + 빈 일기 모달

- **담당 시나리오**: Scenario 10 (full), Scenario 11 (full)
- **크기**: M (1 컴포넌트 + 1 테스트 + page 통합)
- **의존성**: T1, T5
- **권장 실행 순서**: 의존성만 보면 T9 직후로 앞당겨 실행해도 무방하다. save→view loop을 일찍 닫으면 사용자 가치 곡선이 더 빨리 가팔라진다. execute-plan에서 Step 2(Task 순서 결정) 시 이 권고를 검토하고 우선순위에 따라 재배치한다.
- **참조**: `shadcn` — Dialog (Title 필수)
- **구현 대상**:
  - `components/chat-diary/DiaryDetail.tsx` + test
  - `app/page.tsx` (Modify — 달력 onSelect → 모달 오픈)
  - `components/chat-diary/Calendar.tsx` (Modify — 점 없는 셀도 클릭 가능하게, 다만 onSelect로 통일된 시그니처)
- **수용 기준**:
  - [ ] 일기 있는 4월 28일 클릭 → 모달이 열리고 헤더에 "2026년 4월 28일 (화)" 풀 날짜가 표시된다
  - [ ] 모달 본문에 저장된 일기 텍스트가 그대로 표시된다
  - [ ] 모달에 [편집] 버튼과 [삭제] 버튼이 보인다 (동작은 T14, T15)
  - [ ] 일기 없는 4월 27일 클릭 → 모달이 열리고 "이 날짜에는 아직 일기가 없어요" + "채팅으로 그날 일을 들려주세요" 안내가 표시된다
  - [ ] 빈 일기 모달엔 [편집]/[삭제] 버튼이 표시되지 않는다
  - [ ] 빈 일기 모달에 [이 날짜 채팅으로 들려주기] 버튼이 보이고, 클릭 시 모달이 닫히면서 Composer textarea에 `"<해당 날짜>에 "` (예: `"4월 27일에 "`) 가 prefill되어 포커스된다 (사용자 마찰 제거)
  - [ ] Esc 또는 외부 클릭 → 모달이 닫힌다
- **검증**: `bun run test -- DiaryDetail`, Browser MCP — `/`로 이동, 점 있는/없는 날짜 각 1회 클릭, 증거 `artifacts/chat-diary/evidence/t13.png`

---

### Task 14: 일기 직접 편집 (편집 모드 chip + textarea + 저장/취소)

- **담당 시나리오**: Scenario 12 (full)
- **크기**: S (1 파일 Modify)
- **의존성**: T13
- **참조**: `shadcn` — Textarea, Button, Badge
- **구현 대상**:
  - `components/chat-diary/DiaryDetail.tsx` (Modify — 편집 모드 토글)
- **수용 기준**:
  - [ ] [편집] 클릭 → 본문이 textarea로 바뀌고 헤더에 "편집 모드" 칩이 보인다
  - [ ] 편집 모드 진입 시 모달 우상단 [닫기] 버튼(`aria-label="닫기"`)이 `disabled` 상태가 되어 클릭 불가하다
  - [ ] 텍스트 수정 후 [저장] → textarea가 사라지고 새 본문이 표시되며 "편집 모드" 칩이 사라지고 [닫기] 버튼이 다시 활성화된다
  - [ ] 새로고침 후에도 수정된 텍스트가 유지된다 (storage 영속성)
  - [ ] [취소] → 변경사항 폐기, 원본 텍스트로 복귀, [닫기] 버튼 재활성화
- **검증**: `bun run test -- DiaryDetail`

---

### Task 15: 일기 삭제 + 확인 다이얼로그

- **담당 시나리오**: Scenario 13 (full)
- **크기**: S (1 파일 Modify)
- **의존성**: T13
- **참조**: `shadcn` — AlertDialog (확인 다이얼로그)
- **구현 대상**:
  - `components/chat-diary/DiaryDetail.tsx` (Modify — 삭제 + AlertDialog)
- **수용 기준**:
  - [ ] [삭제] 클릭 → "정말 삭제할까요? 이 일기는 되돌릴 수 없어요" AlertDialog가 열린다
  - [ ] [취소] → 다이얼로그 닫히고 일기와 달력 점 그대로
  - [ ] [삭제] 확정 → 모달 닫히고 달력에서 해당 날짜 점이 사라지며 SidebarStats "기록한 날"이 -1
  - [ ] 삭제된 같은 날짜를 다시 클릭하면 빈 일기 모달이 표시된다
- **검증**: `bun run test -- DiaryDetail`

---

### Checkpoint: T13-T15 이후
- [ ] 모든 테스트 통과
- [ ] 빌드 성공
- [ ] 달력 → Detail 흐름이 조회/편집/삭제 모두 end-to-end로 동작

---

### Task 16: Settings 모달 + 스타일 변경 (사이드 카드·헤더 chip 즉시 반영)

- **담당 시나리오**: Scenario 14 (full)
- **크기**: M (1 + 1 + 새 shadcn 컴포넌트)
- **의존성**: T4 (사이드, 헤더), T9 (스타일이 다음 입력에 적용)
- **참조**: `shadcn` — Dialog, RadioGroup (`npx shadcn@latest add radio-group`)
- **구현 대상**:
  - `components/ui/radio-group.tsx` (New, shadcn add)
  - `components/chat-diary/Settings.tsx` + test
  - `app/page.tsx` (Modify — Topbar [⚙] / SidebarStyleCard [변경] 모두 모달 오픈)
- **수용 기준**:
  - [ ] [⚙] 클릭 → 설정 모달이 열린다
  - [ ] 5개 스타일 라디오가 표시되고 기본 스타일(서술식) 옆에 "기본" 배지가 보인다
  - [ ] "나열식" 라디오 클릭 → 즉시 SidebarStyleCard와 ChatHeader chip이 "나열식"으로 갱신된다
  - [ ] 모달 닫은 후 새 입력 → mock API에 `style: "list"`로 호출된다
  - [ ] 기존 4월 28일 일기를 다시 조회 → 본문은 변경 없음 (저장 시점 스타일 보존; 모달 헤더의 스타일 메타가 있다면 원래 값 유지)
  - [ ] SidebarStyleCard [변경] 링크 클릭도 같은 모달을 연다
- **검증**: `bun run test -- Settings page`

---

### Task 17: 채팅 영구 저장 + [대화 초기화] 확인 다이얼로그

- **담당 시나리오**: Scenario 15 (full)
- **크기**: M (2 파일 Modify)
- **의존성**: T1 (storage), T9 (메시지 흐름)
- **참조**: `shadcn` — AlertDialog
- **구현 대상**:
  - `hooks/useChatDiary.ts` (Modify — 메시지 변경 시 storage에 저장; 초기화 시 storage clear)
  - `app/page.tsx` (Modify — Topbar [대화 초기화] → AlertDialog)
- **수용 기준**:
  - [ ] 메시지 추가 직후 새로고침 → 모든 메시지가 동일한 순서로 복원된다
  - [ ] 새로고침 후 이전 PreviewBubble은 `saved` 상태가 아닌 채로 다시 [저장하기]/[다시 써줘] 버튼을 노출한다 (세션 한정 정책)
  - [ ] [대화 초기화] 클릭 → "대화를 초기화할까요? 저장된 일기는 그대로 유지돼요" AlertDialog가 열린다
  - [ ] [초기화] 확정 → 채팅에 환영 메시지 1건만 남고 나머지 사라진다
  - [ ] 초기화 후에도 달력 점들과 SidebarStats는 그대로 유지된다
- **검증**: `bun run test -- useChatDiary page`

---

### Checkpoint: T16-T17 이후
- [ ] 모든 테스트 통과
- [ ] 빌드 성공
- [ ] 데스크탑 환경 핵심 흐름 전부 동작 (Settings + 영속성 포함)

---

### Task 18: 모바일 반응형 + 달력 드로어 (FAB)

- **담당 시나리오**: Scenario 16 (full)
- **크기**: M (1 + 1 + 새 shadcn 컴포넌트 + 페이지 반응형)
- **의존성**: T4, T5, T13
- **참조**: `shadcn` — Sheet (`npx shadcn@latest add sheet`), Dialog Title 필수
- **구현 대상**:
  - `components/ui/sheet.tsx` (New, shadcn add)
  - `components/chat-diary/MobileDrawer.tsx` + test
  - `app/page.tsx` (Modify — `< 880px`에서 사이드 숨기고 FAB + Sheet 노출)
- **수용 기준**:
  - [ ] 폭 < 880px에서 Sidebar(통계·달력·스타일 카드)가 보이지 않고 우하단에 [달력] FAB가 보인다
  - [ ] FAB 클릭 → 하단에서 Sheet 드로어가 올라오고 달력이 보인다
  - [ ] 드로어 안의 점 있는 날짜 클릭 → DiaryDetail 모달이 열리고 드로어는 닫힌다
  - [ ] 드로어 외부 클릭 또는 [닫기] → 드로어가 사라진다
  - [ ] 폭 >= 880px에서는 FAB가 표시되지 않는다
  - [ ] 모바일에서 textarea에 포커스되어 가상 키보드가 올라올 때 MessageList의 마지막 메시지가 키보드에 가려지지 않도록 자동 스크롤된다 (`window.visualViewport`의 `resize` 이벤트로 가시 영역 변경을 감지해 스크롤 보정)
- **검증**: `bun run test -- MobileDrawer`, Browser MCP — viewport 375x667로 변경 후 흐름 검증, 증거 `artifacts/chat-diary/evidence/t18-mobile.png`

---

### Checkpoint: T18 이후
- [ ] 모든 테스트 통과
- [ ] 빌드 성공
- [ ] 데스크탑(>= 880px)과 모바일(< 880px) 양쪽에서 spec의 모든 시나리오가 관찰 가능

---

### Task 19: E2E 스모크 테스트 (Playwright)

- **담당 시나리오**: Scenario 1, 2, 10, 13의 골든 패스를 통합으로 검증
- **크기**: S (1 파일)
- **의존성**: T1-T18
- **참조**:
  - 기존 `e2e/smoke.spec.ts` 구조 참고
  - `playwright.config.ts` (이미 dev 서버 자동 기동)
- **구현 대상**:
  - `e2e/chat-diary.spec.ts`
  - `/api/diary` 엔드포인트는 e2e 환경에서 결정적 mock 응답을 반환하도록 환경변수 분기 (`NEXT_PUBLIC_E2E=1` 시 lib/gemini.ts 우회) 또는 Playwright route intercept로 처리
- **수용 기준**:
  - [ ] 첫 진입 시 환영 메시지 + "기록한 날 0일"이 보인다
  - [ ] textarea에 "오늘 회의 발표했어" 입력 → Enter → 사용자 버블 + thinking 버블 → 미리보기 카드가 나타난다
  - [ ] [저장하기] 클릭 → 달력의 오늘 날짜 셀에 점이 보이고 "기록한 날 1일"로 변한다
  - [ ] 오늘 날짜 셀 클릭 → 모달에 방금 저장된 본문이 표시된다
  - [ ] [삭제] → AlertDialog [삭제] → 달력 점이 사라지고 통계가 0으로 돌아간다
- **검증**: `bun run test:e2e -- chat-diary`

---

## 미결정 항목

- **`/.env.example` 외 운영 키 발급**: 사용자 본인의 Google AI Studio 키. plan 진행과 무관, 실행 직전 사용자에게 확인.

## 결정 이력 (리뷰 반영)

- **E2E Gemini mock 방식**: Playwright `page.route()`로 `/api/diary` 응답 가로채기 확정. 프로덕션 코드에 테스트 분기 미발생.
- **시각 디자인 폴리시(lime accent, paper-edge, pulseDot 등)**: MVP 제외. 본격 적용은 V2. MVP는 shadcn 기본 semantic token 팔레트로 진행.
- **자정 경계·5000자+ 입력 등 엣지 케이스**: MVP 미커버. 사용자가 실제로 마주치면 추가 시나리오로 spec에 등재 후 처리.
