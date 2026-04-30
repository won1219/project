import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/gemini", () => ({
  generateDiary: vi.fn(),
  MissingApiKeyError: class MissingApiKeyError extends Error {},
}));

import { POST } from "../route";
import * as gemini from "@/lib/gemini";

const mocked = gemini.generateDiary as unknown as ReturnType<typeof vi.fn>;

function makeReq(body: unknown): Request {
  return new Request("http://localhost/api/diary", {
    method: "POST",
    body: JSON.stringify(body),
    headers: { "content-type": "application/json" },
  });
}

const baseReq = {
  input: "오늘 회의 발표했어",
  today: "2026-04-30",
  style: "narrative" as const,
  existingForDates: {},
};

beforeEach(() => {
  process.env.GEMINI_API_KEY = "test-key";
});

afterEach(() => {
  mocked.mockReset();
});

describe("POST /api/diary", () => {
  it("returns cards on a valid Gemini response", async () => {
    mocked.mockResolvedValue(
      JSON.stringify({
        cards: [
          { date: "2026-04-30", style: "narrative", text: "오늘은 회의에서 발표를 했다." },
        ],
      }),
    );
    const res = await POST(makeReq(baseReq));
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.cards).toHaveLength(1);
    expect(json.cards[0].date).toBe("2026-04-30");
  });

  it("returns multiple cards for multi-date input (S5)", async () => {
    mocked.mockResolvedValue(
      JSON.stringify({
        cards: [
          { date: "2026-04-28", style: "narrative", text: "그저께" },
          { date: "2026-04-29", style: "narrative", text: "어제" },
          { date: "2026-04-30", style: "narrative", text: "오늘" },
        ],
      }),
    );
    const res = await POST(makeReq(baseReq));
    const json = await res.json();
    expect(json.cards).toHaveLength(3);
  });

  it("passes through reject:smalltalk (S9)", async () => {
    mocked.mockResolvedValue(
      JSON.stringify({ reject: "smalltalk", message: "오늘 일이 있으면 들려주세요" }),
    );
    const res = await POST(makeReq(baseReq));
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.reject).toBe("smalltalk");
    expect(json.message).toBeTruthy();
  });

  it("passes through reject:future (S8)", async () => {
    mocked.mockResolvedValue(
      JSON.stringify({ reject: "future", message: "지난 일을 기록하는 곳" }),
    );
    const res = await POST(makeReq(baseReq));
    const json = await res.json();
    expect(json.reject).toBe("future");
  });

  it("rejects non-ISO date with 500 invalid_response", async () => {
    mocked.mockResolvedValue(
      JSON.stringify({
        cards: [{ date: "4월 29일", style: "narrative", text: "..." }],
      }),
    );
    const res = await POST(makeReq(baseReq));
    expect(res.status).toBe(500);
    const json = await res.json();
    expect(json.error).toBe("invalid_response");
  });

  it("rejects unparsable JSON from Gemini with 500 invalid_response", async () => {
    mocked.mockResolvedValue("not json at all");
    const res = await POST(makeReq(baseReq));
    expect(res.status).toBe(500);
    expect((await res.json()).error).toBe("invalid_response");
  });

  it("returns 500 missing_api_key when MissingApiKeyError thrown", async () => {
    mocked.mockRejectedValue(new gemini.MissingApiKeyError());
    const res = await POST(makeReq(baseReq));
    expect(res.status).toBe(500);
    expect((await res.json()).error).toBe("missing_api_key");
  });

  it("returns 400 on invalid request body", async () => {
    const res = await POST(makeReq({ input: "x" })); // missing today/style
    expect(res.status).toBe(400);
  });

  it("filters out future-dated cards (defense-in-depth for the no-future invariant)", async () => {
    mocked.mockResolvedValue(
      JSON.stringify({
        cards: [
          { date: "2026-04-30", style: "narrative", text: "오늘" },
          { date: "2026-05-15", style: "narrative", text: "미래" },
        ],
      }),
    );
    const res = await POST(makeReq(baseReq));
    const json = await res.json();
    expect(res.status).toBe(200);
    expect(json.cards).toHaveLength(1);
    expect(json.cards[0].date).toBe("2026-04-30");
  });

  it("returns reject:future when ALL cards are future-dated", async () => {
    mocked.mockResolvedValue(
      JSON.stringify({
        cards: [{ date: "2026-05-15", style: "narrative", text: "미래만" }],
      }),
    );
    const res = await POST(makeReq(baseReq));
    const json = await res.json();
    expect(res.status).toBe(200);
    expect(json.reject).toBe("future");
  });
});
