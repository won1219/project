"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ChatMessage, Diary, DiaryMap, Settings } from "@/types/diary";
import { DEFAULT_SETTINGS } from "@/types/diary";
import { fmtKey, addDays } from "@/lib/date";
import { calculateStreak } from "@/lib/streak";
import {
  loadChat,
  loadDiaries,
  loadSettings,
  saveChat,
  saveDiaries,
  saveSettings,
} from "@/lib/storage";

let __mid = 1000;
function nextId(): string {
  __mid += 1;
  return `m${__mid}-${Math.random().toString(36).slice(2, 7)}`;
}

const WELCOME_MESSAGE: ChatMessage = {
  id: "welcome",
  role: "ai",
  kind: "welcome",
  text: "안녕하세요! 오늘 있었던 일을 편하게 들려주세요.",
};

interface UseChatDiaryOptions {
  today: Date;
  initialDiaries?: DiaryMap;
  initialMessages?: ChatMessage[];
  initialSettings?: Settings;
  /**
   * Default `true`: the hook hydrates from localStorage on mount and writes
   * back on change. Tests should pass `false` to keep state isolated.
   */
  persist?: boolean;
}

export interface UseChatDiaryReturn {
  today: Date;
  messages: ChatMessage[];
  diaries: DiaryMap;
  settings: Settings;
  thinking: boolean;
  totalDays: number;
  streakDays: number;
  send: (text: string) => Promise<void>;
  save: (m: ChatMessage) => void;
  regenerate: (m: ChatMessage) => Promise<void>;
  deleteDiary: (dateKey: string) => void;
  editDiary: (dateKey: string, text: string) => void;
  setStyle: (style: Settings["style"]) => void;
  resetChat: () => void;
}

export function useChatDiary(options: UseChatDiaryOptions): UseChatDiaryReturn {
  const { today, persist = true } = options;

  const [messages, setMessages] = useState<ChatMessage[]>(
    () => options.initialMessages ?? [WELCOME_MESSAGE],
  );
  const [diaries, setDiaries] = useState<DiaryMap>(() => options.initialDiaries ?? {});
  const [settings, setSettings] = useState<Settings>(
    () => options.initialSettings ?? DEFAULT_SETTINGS,
  );
  const [thinking, setThinking] = useState(false);
  const [hydrated, setHydrated] = useState(!persist);
  // Synchronous guard — `thinking` state is captured stale in callbacks; a ref
  // gives us same-tick rejection of double-submits.
  const inFlightRef = useRef(false);

  // Hydrate from localStorage on mount. Done as effect (not lazy initial state)
  // so server-rendered HTML matches the client first paint.
  useEffect(() => {
    if (!persist) return;
    const storedMessages = loadChat();
    const storedDiaries = loadDiaries();
    const storedSettings = loadSettings();
    if (storedMessages.length > 0) setMessages(storedMessages);
    if (Object.keys(storedDiaries).length > 0) setDiaries(storedDiaries);
    setSettings(storedSettings);
    setHydrated(true);
  }, [persist]);

  useEffect(() => {
    if (!persist || !hydrated) return;
    saveChat(messages);
  }, [persist, hydrated, messages]);

  useEffect(() => {
    if (!persist || !hydrated) return;
    saveDiaries(diaries);
  }, [persist, hydrated, diaries]);

  useEffect(() => {
    if (!persist || !hydrated) return;
    saveSettings(settings);
  }, [persist, hydrated, settings]);

  const totalDays = Object.keys(diaries).length;
  const streakDays = useMemo(() => calculateStreak(diaries, today), [diaries, today]);

  const buildExistingForDates = useCallback(
    (current: DiaryMap): Record<string, string> => {
      // Send today + recent 7 days so the LLM can merge same-day or
      // refer to recently mentioned days when computing date references.
      const out: Record<string, string> = {};
      for (let offset = 0; offset >= -7; offset--) {
        const k = fmtKey(addDays(today, offset));
        if (current[k]) out[k] = current[k].text;
      }
      return out;
    },
    [today],
  );

  const callApi = useCallback(
    async (input: string, currentDiaries: DiaryMap): Promise<ChatMessage[]> => {
      const res = await fetch("/api/diary", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          input,
          today: fmtKey(today),
          style: settings.style,
          existingForDates: buildExistingForDates(currentDiaries),
        }),
      });
      if (res.status === 429) {
        const body = await res.json().catch(() => ({}));
        const message =
          (body as { message?: string }).message ??
          "잠깐 사용량이 몰려서 응답을 못 가져왔어요. 1분쯤 후 다시 시도해주세요.";
        return [{ id: nextId(), role: "ai", kind: "error", text: message, sourceText: input }];
      }
      if (!res.ok) throw new Error(`api ${res.status}`);
      const data = (await res.json()) as
        | { reject: "smalltalk" | "future"; message: string }
        | { cards: Array<{ date: string; style: Settings["style"]; text: string }> };

      if ("reject" in data) {
        return [{ id: nextId(), role: "ai", kind: "info", text: data.message }];
      }
      return data.cards.map((c) => ({
        id: nextId(),
        role: "ai",
        kind: "preview",
        date: c.date,
        style: c.style,
        text: c.text,
        sourceText: input,
      }));
    },
    [buildExistingForDates, settings.style, today],
  );

  const send = useCallback(
    async (text: string) => {
      const trimmed = text.trim();
      if (!trimmed || inFlightRef.current) return;
      inFlightRef.current = true;

      // Auto-approve any unsaved preview cards from prior turns: moving on
      // to the next message implicitly accepts the suggestion.
      const autoSaved: DiaryMap = {};
      for (const m of messages) {
        if (
          m.kind === "preview" &&
          m.date &&
          m.text &&
          m.style &&
          diaries[m.date]?.text !== m.text
        ) {
          autoSaved[m.date] = { text: m.text, style: m.style };
        }
      }
      const merged: DiaryMap =
        Object.keys(autoSaved).length > 0 ? { ...diaries, ...autoSaved } : diaries;
      if (merged !== diaries) setDiaries(merged);

      const userMsg: ChatMessage = {
        id: nextId(),
        role: "user",
        kind: "user",
        text: trimmed,
      };
      const thinkingMsg: ChatMessage = {
        id: nextId(),
        role: "ai",
        kind: "thinking",
      };

      setMessages((cur) => [...cur, userMsg, thinkingMsg]);
      setThinking(true);

      try {
        const apiResult = await callApi(trimmed, merged);
        setMessages((cur) =>
          cur.flatMap((m) => (m.id === thinkingMsg.id ? apiResult : [m])),
        );
      } catch {
        setMessages((cur) =>
          cur.map((m) =>
            m.id === thinkingMsg.id
              ? { id: m.id, role: "ai", kind: "error", text: "응답을 가져오지 못했어요", sourceText: trimmed }
              : m,
          ),
        );
      } finally {
        inFlightRef.current = false;
        setThinking(false);
      }
    },
    [callApi, diaries, messages],
  );

  const save = useCallback((m: ChatMessage) => {
    if (!m.date || !m.text || !m.style) return;
    const date = m.date;
    const text = m.text;
    const style = m.style;
    setDiaries((cur) => ({ ...cur, [date]: { text, style } as Diary }));
  }, []);

  const regenerate = useCallback(
    async (m: ChatMessage) => {
      if (!m.sourceText || inFlightRef.current) return;
      inFlightRef.current = true;

      // Replace the target preview with a thinking placeholder at the same position.
      const placeholderId = nextId();
      setMessages((cur) =>
        cur.map((x) =>
          x.id === m.id ? { id: placeholderId, role: "ai", kind: "thinking" } : x,
        ),
      );
      setThinking(true);

      try {
        const apiResult = await callApi(m.sourceText, diaries);
        setMessages((cur) =>
          cur.flatMap((x) => (x.id === placeholderId ? apiResult : [x])),
        );
      } catch {
        setMessages((cur) =>
          cur.map((x) =>
            x.id === placeholderId
              ? { id: x.id, role: "ai", kind: "error", text: "응답을 가져오지 못했어요", sourceText: m.sourceText }
              : x,
          ),
        );
      } finally {
        inFlightRef.current = false;
        setThinking(false);
      }
    },
    [callApi, diaries],
  );

  const deleteDiary = useCallback((dateKey: string) => {
    setDiaries((cur) => {
      if (!cur[dateKey]) return cur;
      const next = { ...cur };
      delete next[dateKey];
      return next;
    });
  }, []);

  const editDiary = useCallback((dateKey: string, text: string) => {
    setDiaries((cur) =>
      cur[dateKey] ? { ...cur, [dateKey]: { ...cur[dateKey], text } } : cur,
    );
  }, []);

  const setStyle = useCallback((style: Settings["style"]) => {
    setSettings((cur) => ({ ...cur, style }));
  }, []);

  const resetChat = useCallback(() => {
    setMessages([WELCOME_MESSAGE]);
  }, []);

  return {
    today,
    messages,
    diaries,
    settings,
    thinking,
    totalDays,
    streakDays,
    send,
    save,
    regenerate,
    deleteDiary,
    editDiary,
    setStyle,
    resetChat,
  };
}
