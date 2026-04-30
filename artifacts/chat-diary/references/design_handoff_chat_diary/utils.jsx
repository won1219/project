/* global React */
const { useState, useEffect, useRef, useMemo, useCallback } = React;

// ──────────────────────────────────────────────────────────
// Date helpers
// ──────────────────────────────────────────────────────────
const TODAY = new Date(2026, 3, 30); // Apr 30 2026 — fixed "today" for demo
const fmtKey = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const fmtKor = (d) => `${d.getMonth() + 1}월 ${d.getDate()}일`;
const fmtKorFull = (d) => {
  const dow = ["일", "월", "화", "수", "목", "금", "토"][d.getDay()];
  return `${d.getFullYear()}년 ${d.getMonth() + 1}월 ${d.getDate()}일 (${dow})`;
};
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };

// ──────────────────────────────────────────────────────────
// Initial seed data
// ──────────────────────────────────────────────────────────
const SEED_DIARIES = {
  [fmtKey(addDays(TODAY, -2))]: {
    text: "오늘은 도서관에서 책을 읽었다. 오랜만에 차분한 시간이었고, 저녁에는 친구와 통화하며 일주일을 정리했다.",
    style: "narrative",
  },
  [fmtKey(addDays(TODAY, -5))]: {
    text: "산책길에 벚꽃이 만개했다. 바람이 불 때마다 꽃잎이 흩날렸고, 그 모습이 한참 동안 마음에 남았다.",
    style: "narrative",
  },
  [fmtKey(addDays(TODAY, -9))]: {
    text: "- 아침 러닝 5km\n- 점심 약속 (수진이랑 파스타)\n- 새 프로젝트 킥오프 미팅\n- 저녁엔 영화 한 편",
    style: "list",
  },
  [fmtKey(addDays(TODAY, -14))]: {
    text: "감사한 일 세 가지\n1. 따뜻한 커피 한 잔으로 시작한 아침\n2. 동료가 건넨 칭찬 한마디\n3. 무사히 마친 하루",
    style: "gratitude",
  },
};

const SEED_CHAT = [
  { role: "ai", kind: "welcome", text: "안녕하세요! 오늘 있었던 일을 편하게 들려주세요. 일기로 정리해드릴게요.", hint: "'어제 ~했어'처럼 다른 날짜도 가능해요." },
];

// ──────────────────────────────────────────────────────────
// Style label map
// ──────────────────────────────────────────────────────────
const STYLES = {
  conversational: { label: "대화식", desc: "일기장아, 오늘은…" },
  narrative: { label: "서술식", desc: "오늘은 …했다", default: true },
  list: { label: "나열식", desc: "- 회의 발표 / - 치킨" },
  emotion: { label: "감정 일기", desc: "오늘 느낀 감정 중심" },
  gratitude: { label: "감사 일기", desc: "감사한 일 세 가지" },
};

// ──────────────────────────────────────────────────────────
// Mock AI: parse input → produce diary preview cards per date
// ──────────────────────────────────────────────────────────
function mockAI(userText, style, today, existing) {
  const t = userText.trim();
  if (!t) return { reject: "empty" };

  // very simple intent classification
  const lower = t.toLowerCase();
  const greet = /^(안녕|하이|hi|hello|반가|날씨)/.test(lower);
  if (greet && t.length < 12) {
    return {
      reject: "smalltalk",
      message: "오늘 있었던 일이나 느낀 감정이 있으면 들려주세요. 일기로 정리해드릴게요.",
    };
  }

  // detect future-only schedule
  const futureSchedule = /내일.*(회의|약속|미팅|일정|시간|오후|오전).*$/.test(t) && !/기대|걱정|설레|불안/.test(t) && t.length < 30;
  if (futureSchedule) {
    return {
      reject: "future",
      message: "일기는 지난 일을 기록하는 곳이에요. 오늘 있었던 일이나 느낀 감정이 있다면 들려주세요.",
    };
  }

  // determine target date(s)
  const cards = [];
  const has = (re) => re.test(t);

  if (has(/그저께|이틀\s?전/)) {
    cards.push({ date: addDays(today, -2), excerpt: extractAround(t, /그저께|이틀\s?전/) });
  }
  if (has(/어제/)) {
    cards.push({ date: addDays(today, -1), excerpt: extractAround(t, /어제/) });
  }
  if (has(/오늘|방금|지금/) || cards.length === 0) {
    cards.push({ date: today, excerpt: extractAround(t, /오늘|방금|지금/) || t });
  }

  // generate text per card based on style + (existing for merge)
  return {
    reject: null,
    cards: cards.map((c) => ({
      date: c.date,
      style,
      text: composeDiary(c.excerpt, style, existing[fmtKey(c.date)]),
    })),
  };
}

function extractAround(text, re) {
  const m = text.match(re);
  if (!m) return "";
  // crude: return whole text minus trigger word
  return text.replace(re, "").replace(/^[\s,.\-]+|[\s,.\-]+$/g, "").trim();
}

function composeDiary(raw, style, existing) {
  const r = raw || "오늘 있었던 일";
  const existingTxt = existing && existing.text ? existing.text : null;

  switch (style) {
    case "conversational":
      return `일기장아, 오늘은 ${r}. ${existingTxt ? "참, 아까 적었던 것처럼 " + existingTxt.split(".")[0] + "도 있었어." : "이런 하루였어."}`;
    case "list": {
      const items = r.split(/[.,。]|그리고|또/).map((s) => s.trim()).filter(Boolean);
      const merged = existingTxt && existingTxt.startsWith("-")
        ? existingTxt + "\n" + items.map((i) => "- " + i).join("\n")
        : items.map((i) => "- " + i).join("\n");
      return merged || "- " + r;
    }
    case "emotion":
      return `오늘은 마음이 여러 갈래로 흘렀다. ${r}. 그 안에서 느낀 작은 떨림과 안도감이 함께 남는 하루였다.${existingTxt ? "\n\n앞서 적었던 " + existingTxt.split(".")[0] + " 일도 함께 떠오른다." : ""}`;
    case "gratitude":
      return `감사한 일 세 가지\n1. ${r}\n2. 무사히 흘러간 하루\n3. 이렇게 적어둘 수 있는 시간`;
    case "narrative":
    default: {
      const base = `오늘은 ${r}. 떨리기도, 후련하기도 한 하루였다.`;
      if (existingTxt) {
        return existingTxt.replace(/\.$/, "") + ". 그리고 " + r + ".";
      }
      return base;
    }
  }
}

// ──────────────────────────────────────────────────────────
// Icons (inline SVG, no external deps)
// ──────────────────────────────────────────────────────────
const Icon = ({ name, size = 16, stroke = 1.75, style }) => {
  const s = size;
  const props = {
    width: s, height: s, viewBox: "0 0 24 24", fill: "none",
    stroke: "currentColor", strokeWidth: stroke, strokeLinecap: "round", strokeLinejoin: "round",
    style,
  };
  switch (name) {
    case "send": return <svg {...props}><path d="M22 2 11 13" /><path d="M22 2 15 22l-4-9-9-4 20-7Z" /></svg>;
    case "settings": return <svg {...props}><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" /></svg>;
    case "x": return <svg {...props}><path d="M18 6 6 18" /><path d="M6 6l12 12" /></svg>;
    case "chevron-left": return <svg {...props}><path d="m15 18-6-6 6-6" /></svg>;
    case "chevron-right": return <svg {...props}><path d="m9 18 6-6-6-6" /></svg>;
    case "chevron-up": return <svg {...props}><path d="m18 15-6-6-6 6" /></svg>;
    case "calendar": return <svg {...props}><rect width="18" height="18" x="3" y="4" rx="2" /><path d="M16 2v4M8 2v4M3 10h18" /></svg>;
    case "book": return <svg {...props}><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" /><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2Z" /></svg>;
    case "trash": return <svg {...props}><path d="M3 6h18" /><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" /><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" /></svg>;
    case "pencil": return <svg {...props}><path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497Z" /><path d="m15 5 4 4" /></svg>;
    case "rotate": return <svg {...props}><path d="M3 12a9 9 0 1 0 3-6.7L3 8" /><path d="M3 3v5h5" /></svg>;
    case "check": return <svg {...props}><path d="M20 6 9 17l-5-5" /></svg>;
    case "sparkles": return <svg {...props}><path d="M9.94 13.06 8 18l-1.94-4.94L1 11l5.06-2.06L8 4l1.94 4.94L15 11Z" /><path d="M18 3v4M16 5h4M19 16v3M17.5 17.5h3" /></svg>;
    case "menu": return <svg {...props}><path d="M3 6h18M3 12h18M3 18h18" /></svg>;
    default: return null;
  }
};

window.Icon = Icon;
window.dateUtils = { TODAY, fmtKey, fmtKor, fmtKorFull, addDays };
window.appData = { SEED_DIARIES, SEED_CHAT, STYLES };
window.aiUtils = { mockAI };
