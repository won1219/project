import {
  DEFAULT_SETTINGS,
  type ChatMessage,
  type DiaryMap,
  type Settings,
} from "@/types/diary";

const KEY_DIARIES = "chatdiary:diaries";
const KEY_CHAT = "chatdiary:chat";
const KEY_SETTINGS = "chatdiary:settings";

function read<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  const raw = window.localStorage.getItem(key);
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function write<T>(key: string, value: T): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(key, JSON.stringify(value));
}

export function loadDiaries(): DiaryMap {
  return read<DiaryMap>(KEY_DIARIES, {});
}

export function saveDiaries(diaries: DiaryMap): void {
  write(KEY_DIARIES, diaries);
}

export function removeDiary(dateKey: string): void {
  const diaries = loadDiaries();
  delete diaries[dateKey];
  saveDiaries(diaries);
}

export function loadChat(): ChatMessage[] {
  return read<ChatMessage[]>(KEY_CHAT, []);
}

export function saveChat(messages: ChatMessage[]): void {
  write(KEY_CHAT, messages);
}

export function loadSettings(): Settings {
  return read<Settings>(KEY_SETTINGS, DEFAULT_SETTINGS);
}

export function saveSettings(settings: Settings): void {
  write(KEY_SETTINGS, settings);
}
