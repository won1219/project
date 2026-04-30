import { describe, expect, it, vi, afterEach } from "vitest";
import { now } from "./clock";

afterEach(() => {
  vi.useRealTimers();
});

describe("clock.now", () => {
  it("returns a Date instance", () => {
    expect(now()).toBeInstanceOf(Date);
  });

  it("respects vi fake timers (mockable for deterministic tests)", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 3, 30, 12, 0, 0));
    expect(now().toISOString().slice(0, 10)).toBe("2026-04-30");
  });
});
