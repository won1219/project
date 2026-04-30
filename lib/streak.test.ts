import { describe, expect, it } from "vitest";
import { calculateStreak } from "./streak";
import type { DiaryMap } from "@/types/diary";

const TODAY = new Date(2026, 3, 30); // 2026-04-30

const diary = (text = "x") => ({ text, style: "narrative" as const });

describe("calculateStreak", () => {
  it("returns 0 when no diaries exist", () => {
    expect(calculateStreak({}, TODAY)).toBe(0);
  });

  it("returns 0 when today has no entry, even if yesterday does", () => {
    const diaries: DiaryMap = {
      "2026-04-29": diary(),
    };
    expect(calculateStreak(diaries, TODAY)).toBe(0);
  });

  it("returns 1 when only today has an entry", () => {
    const diaries: DiaryMap = {
      "2026-04-30": diary(),
    };
    expect(calculateStreak(diaries, TODAY)).toBe(1);
  });

  it("returns N for N consecutive days ending today", () => {
    const diaries: DiaryMap = {
      "2026-04-28": diary(),
      "2026-04-29": diary(),
      "2026-04-30": diary(),
    };
    expect(calculateStreak(diaries, TODAY)).toBe(3);
  });

  it("stops at the first gap going backwards from today", () => {
    const diaries: DiaryMap = {
      "2026-04-26": diary(),
      "2026-04-29": diary(),
      "2026-04-30": diary(),
    };
    expect(calculateStreak(diaries, TODAY)).toBe(2);
  });
});
