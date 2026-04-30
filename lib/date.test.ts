import { describe, expect, it } from "vitest";
import { addDays, fmtKey, fmtKor, fmtKorFull } from "./date";

const D = (y: number, m: number, day: number) => new Date(y, m - 1, day);

describe("date utils", () => {
  it("fmtKey returns ISO YYYY-MM-DD", () => {
    expect(fmtKey(D(2026, 4, 30))).toBe("2026-04-30");
    expect(fmtKey(D(2026, 1, 5))).toBe("2026-01-05");
  });

  it("fmtKor returns Korean short form", () => {
    expect(fmtKor(D(2026, 4, 30))).toBe("4월 30일");
    expect(fmtKor(D(2026, 12, 1))).toBe("12월 1일");
  });

  it("fmtKorFull returns Korean full date with day-of-week", () => {
    // 2026-04-30 is a Thursday → 목
    expect(fmtKorFull(D(2026, 4, 30))).toBe("2026년 4월 30일 (목)");
  });

  it("addDays moves forward and backward correctly", () => {
    expect(fmtKey(addDays(D(2026, 4, 30), -2))).toBe("2026-04-28");
    expect(fmtKey(addDays(D(2026, 4, 30), 1))).toBe("2026-05-01");
    expect(fmtKey(addDays(D(2026, 4, 30), 0))).toBe("2026-04-30");
  });
});
