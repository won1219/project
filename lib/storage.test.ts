import { beforeEach, describe, expect, it } from "vitest";
import {
  loadChat,
  loadDiaries,
  loadSettings,
  removeDiary,
  saveChat,
  saveDiaries,
  saveSettings,
} from "./storage";
import { DEFAULT_SETTINGS, type ChatMessage, type DiaryMap } from "@/types/diary";

beforeEach(() => {
  localStorage.clear();
});

describe("storage — diaries round-trip", () => {
  it("saves and reloads a diary by date key", () => {
    const diaries: DiaryMap = {
      "2026-04-30": { text: "오늘 회의 발표", style: "narrative" },
    };
    saveDiaries(diaries);
    expect(loadDiaries()).toEqual(diaries);
  });

  it("removeDiary deletes the key but keeps others", () => {
    saveDiaries({
      "2026-04-29": { text: "어제", style: "narrative" },
      "2026-04-30": { text: "오늘", style: "list" },
    });
    removeDiary("2026-04-29");
    expect(loadDiaries()).toEqual({
      "2026-04-30": { text: "오늘", style: "list" },
    });
  });

  it("loadDiaries returns empty object when nothing saved", () => {
    expect(loadDiaries()).toEqual({});
  });
});

describe("storage — chat round-trip", () => {
  it("saves and reloads chat messages preserving order", () => {
    const msgs: ChatMessage[] = [
      { id: "a", role: "ai", kind: "welcome", text: "환영" },
      { id: "b", role: "user", kind: "user", text: "안녕" },
    ];
    saveChat(msgs);
    expect(loadChat()).toEqual(msgs);
  });

  it("loadChat returns empty array when nothing saved", () => {
    expect(loadChat()).toEqual([]);
  });
});

describe("storage — settings round-trip", () => {
  it("saves and reloads settings", () => {
    saveSettings({ style: "list" });
    expect(loadSettings()).toEqual({ style: "list" });
  });

  it("loadSettings returns default when nothing saved", () => {
    expect(loadSettings()).toEqual(DEFAULT_SETTINGS);
  });
});
