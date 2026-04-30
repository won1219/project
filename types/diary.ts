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
  | "thinking"
  | "queued";

export interface ChatMessage {
  id: string;
  role: "user" | "ai";
  kind: ChatMessageKind;
  text?: string;
  date?: string;
  style?: DiaryStyle;
  sourceText?: string;
  /** Epoch ms at which the queued retry will fire. Only set on `queued` messages. */
  retryAt?: number;
  /** How many auto-retries have been issued so far for this user input. */
  attemptCount?: number;
}

export interface Settings {
  style: DiaryStyle;
}

export const DEFAULT_SETTINGS: Settings = { style: "narrative" };
