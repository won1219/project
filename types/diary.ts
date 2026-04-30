export type DiaryStyle =
  | "conversational"
  | "narrative"
  | "list"
  | "emotion"
  | "gratitude";

export interface Diary {
  text: string;
  style: DiaryStyle;
}

export type DiaryMap = Record<string, Diary>;

export type ChatMessageKind =
  | "welcome"
  | "user"
  | "preview"
  | "info"
  | "error"
  | "thinking";

export interface ChatMessage {
  id: string;
  role: "user" | "ai";
  kind: ChatMessageKind;
  text?: string;
  date?: string;
  style?: DiaryStyle;
  sourceText?: string;
}

export interface Settings {
  style: DiaryStyle;
}

export const DEFAULT_SETTINGS: Settings = { style: "narrative" };
