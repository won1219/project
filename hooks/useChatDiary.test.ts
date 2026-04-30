import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, renderHook } from "@testing-library/react";
import { useChatDiary } from "./useChatDiary";

const TODAY = new Date(2026, 3, 30);

interface MockResponse {
  status?: number;
  body: unknown;
}

let lastFetchInit: RequestInit | undefined;
let lastFetchUrl: string | URL | RequestInfo | undefined;

function mockFetchResponse(response: MockResponse | Error) {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: RequestInfo | URL, init?: RequestInit) => {
      lastFetchUrl = url;
      lastFetchInit = init;
      if (response instanceof Error) throw response;
      return new Response(JSON.stringify(response.body), {
        status: response.status ?? 200,
        headers: { "content-type": "application/json" },
      });
    }),
  );
}

beforeEach(() => {
  lastFetchUrl = undefined;
  lastFetchInit = undefined;
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("useChatDiary — send happy path", () => {
  it("appends user + thinking, then replaces thinking with preview cards (S2)", async () => {
    mockFetchResponse({
      body: {
        cards: [
          { date: "2026-04-30", style: "narrative", text: "오늘은 회의에서 발표를 했다." },
        ],
      },
    });
    const { result } = renderHook(() => useChatDiary({ today: TODAY, persist: false }));

    await act(async () => {
      await result.current.send("오늘 회의 발표했어");
    });

    expect(lastFetchUrl).toBe("/api/diary");
    expect(lastFetchInit?.method).toBe("POST");
    const sent = JSON.parse(lastFetchInit!.body as string);
    expect(sent.input).toBe("오늘 회의 발표했어");
    expect(sent.today).toBe("2026-04-30");
    expect(sent.style).toBe("narrative");

    const kinds = result.current.messages.map((m) => m.kind);
    expect(kinds).toEqual(["welcome", "user", "preview"]);
    expect(result.current.thinking).toBe(false);
  });

  it("ignores second send while the first is in flight (synchronous ref guard)", async () => {
    let resolveFetch!: (response: Response) => void;
    vi.stubGlobal(
      "fetch",
      vi.fn(
        () =>
          new Promise<Response>((resolve) => {
            resolveFetch = resolve;
          }),
      ),
    );
    const { result } = renderHook(() => useChatDiary({ today: TODAY, persist: false }));

    let firstSend!: Promise<void>;
    let secondSend!: Promise<void>;
    await act(async () => {
      firstSend = result.current.send("first");
      // synchronously call again before fetch resolves — should be rejected
      secondSend = result.current.send("second");
    });

    // Resolve fetch so the first send completes
    await act(async () => {
      resolveFetch(
        new Response(
          JSON.stringify({ cards: [{ date: "2026-04-30", style: "narrative", text: "ok" }] }),
          { status: 200, headers: { "content-type": "application/json" } },
        ),
      );
      await firstSend;
      await secondSend;
    });

    const userBubbles = result.current.messages.filter((m) => m.kind === "user");
    expect(userBubbles).toHaveLength(1);
    expect(userBubbles[0].text).toBe("first");
  });

  it("ignores empty input", async () => {
    mockFetchResponse({ body: { cards: [] } });
    const { result } = renderHook(() => useChatDiary({ today: TODAY, persist: false }));
    await act(async () => {
      await result.current.send("   ");
    });
    expect(global.fetch).not.toHaveBeenCalled();
    expect(result.current.messages).toHaveLength(1); // only welcome
  });
});

describe("useChatDiary — save action (S2)", () => {
  it("save persists diary, marks message id as saved, updates totalDays + streak", async () => {
    mockFetchResponse({
      body: {
        cards: [{ date: "2026-04-30", style: "narrative", text: "오늘 일기" }],
      },
    });
    const { result } = renderHook(() => useChatDiary({ today: TODAY, persist: false }));
    await act(async () => {
      await result.current.send("오늘");
    });

    const preview = result.current.messages.find((m) => m.kind === "preview")!;
    act(() => result.current.save(preview));

    expect(result.current.diaries["2026-04-30"]).toEqual({
      text: "오늘 일기",
      style: "narrative",
    });
    expect(result.current.totalDays).toBe(1);
    expect(result.current.streakDays).toBe(1);
  });
});

describe("useChatDiary — multi-date independent save (S5)", () => {
  it("saving one card does not mark the others as saved", async () => {
    mockFetchResponse({
      body: {
        cards: [
          { date: "2026-04-28", style: "narrative", text: "그저께" },
          { date: "2026-04-29", style: "narrative", text: "어제" },
          { date: "2026-04-30", style: "narrative", text: "오늘" },
        ],
      },
    });
    const { result } = renderHook(() => useChatDiary({ today: TODAY, persist: false }));
    await act(async () => {
      await result.current.send("어제는 ... 오늘은 ... 그저께는 ...");
    });

    const previews = result.current.messages.filter((m) => m.kind === "preview");
    expect(previews).toHaveLength(3);
    act(() => result.current.save(previews[1])); // only middle (어제)

    expect(result.current.diaries).toEqual({
      "2026-04-29": { text: "어제", style: "narrative" },
    });
  });
});

describe("useChatDiary — auto-approve unsaved previews on next send", () => {
  it("sending a new message auto-saves any prior unsaved preview cards", async () => {
    mockFetchResponse({
      body: { cards: [{ date: "2026-04-29", style: "narrative", text: "첫 번째 일기" }] },
    });
    const { result } = renderHook(() => useChatDiary({ today: TODAY, persist: false }));
    await act(async () => {
      await result.current.send("어제 얘기");
    });
    expect(result.current.diaries).toEqual({});

    mockFetchResponse({
      body: { cards: [{ date: "2026-04-30", style: "narrative", text: "두 번째 일기" }] },
    });
    await act(async () => {
      await result.current.send("오늘 얘기");
    });

    expect(result.current.diaries).toEqual({
      "2026-04-29": { text: "첫 번째 일기", style: "narrative" },
    });
  });

  it("auto-approve does not overwrite previews already explicitly saved", async () => {
    mockFetchResponse({
      body: { cards: [{ date: "2026-04-29", style: "narrative", text: "최초 본문" }] },
    });
    const { result } = renderHook(() => useChatDiary({ today: TODAY, persist: false }));
    await act(async () => {
      await result.current.send("어제 얘기");
    });
    const preview = result.current.messages.find((m) => m.kind === "preview")!;
    act(() => result.current.save(preview));

    mockFetchResponse({ body: { cards: [{ date: "2026-04-30", style: "narrative", text: "오늘" }] } });
    await act(async () => {
      await result.current.send("오늘 얘기");
    });

    expect(result.current.diaries["2026-04-29"]).toEqual({
      text: "최초 본문",
      style: "narrative",
    });
  });
});

describe("useChatDiary — reject paths (S8, S9)", () => {
  it("smalltalk rejection produces an info bubble, no preview card", async () => {
    mockFetchResponse({
      body: { reject: "smalltalk", message: "오늘 있었던 일이 있다면 들려주세요" },
    });
    const { result } = renderHook(() => useChatDiary({ today: TODAY, persist: false }));
    await act(async () => {
      await result.current.send("안녕");
    });
    const kinds = result.current.messages.map((m) => m.kind);
    expect(kinds).toEqual(["welcome", "user", "info"]);
  });

  it("future-only rejection produces an info bubble", async () => {
    mockFetchResponse({
      body: { reject: "future", message: "지난 일을 기록하는 곳이에요" },
    });
    const { result } = renderHook(() => useChatDiary({ today: TODAY, persist: false }));
    await act(async () => {
      await result.current.send("내일 5월 1일 회의");
    });
    expect(result.current.messages.at(-1)?.kind).toBe("info");
  });
});

describe("useChatDiary — same-day merge (S3, S11)", () => {
  it("send includes existingForDates when today's diary already saved", async () => {
    mockFetchResponse({
      body: {
        cards: [{ date: "2026-04-30", style: "narrative", text: "초기" }],
      },
    });
    const { result } = renderHook(() => useChatDiary({ today: TODAY, persist: false }));
    await act(async () => {
      await result.current.send("오늘 회의");
    });
    act(() => result.current.save(result.current.messages.find((m) => m.kind === "preview")!));

    mockFetchResponse({
      body: {
        cards: [{ date: "2026-04-30", style: "narrative", text: "병합본" }],
      },
    });
    await act(async () => {
      await result.current.send("그리고 영화도");
    });

    const sent = JSON.parse(lastFetchInit!.body as string);
    expect(sent.existingForDates["2026-04-30"]).toBe("초기");
  });
});

describe("useChatDiary — error path (S17)", () => {
  it("network error replaces thinking with error bubble; calendar unchanged", async () => {
    mockFetchResponse(new Error("offline"));
    const { result } = renderHook(() => useChatDiary({ today: TODAY, persist: false }));
    await act(async () => {
      await result.current.send("오늘 회의");
    });
    expect(result.current.messages.at(-1)?.kind).toBe("error");
    expect(result.current.diaries).toEqual({});
    expect(result.current.thinking).toBe(false);
  });

  it("non-2xx response also produces an error bubble", async () => {
    mockFetchResponse({ status: 500, body: { error: "invalid_response" } });
    const { result } = renderHook(() => useChatDiary({ today: TODAY, persist: false }));
    await act(async () => {
      await result.current.send("오늘 회의");
    });
    expect(result.current.messages.at(-1)?.kind).toBe("error");
  });
});

describe("useChatDiary — regenerate (S6)", () => {
  it("regenerate replaces the preview message with new content at the same slot", async () => {
    mockFetchResponse({
      body: { cards: [{ date: "2026-04-30", style: "narrative", text: "v1" }] },
    });
    const { result } = renderHook(() => useChatDiary({ today: TODAY, persist: false }));
    await act(async () => {
      await result.current.send("오늘");
    });
    const v1 = result.current.messages.find((m) => m.kind === "preview")!;
    expect(v1.text).toBe("v1");

    mockFetchResponse({
      body: { cards: [{ date: "2026-04-30", style: "narrative", text: "v2" }] },
    });
    await act(async () => {
      await result.current.regenerate(v1);
    });

    const previews = result.current.messages.filter((m) => m.kind === "preview");
    expect(previews).toHaveLength(1);
    expect(previews[0].text).toBe("v2");
    // calendar still empty (regenerate does not save)
    expect(result.current.diaries).toEqual({});
  });
});

describe("useChatDiary — persistence (S15)", () => {
  it("persist=true hydrates from localStorage on mount and writes back on change", async () => {
    localStorage.setItem(
      "chatdiary:diaries",
      JSON.stringify({ "2026-04-28": { text: "x", style: "narrative" } }),
    );
    localStorage.setItem(
      "chatdiary:chat",
      JSON.stringify([
        { id: "welcome", role: "ai", kind: "welcome", text: "환영" },
        { id: "u1", role: "user", kind: "user", text: "이전 대화" },
      ]),
    );
    localStorage.setItem("chatdiary:settings", JSON.stringify({ style: "list" }));

    const { result } = renderHook(() => useChatDiary({ today: TODAY, persist: true }));
    await act(async () => {});

    expect(result.current.totalDays).toBe(1);
    expect(result.current.messages).toHaveLength(2);
    expect(result.current.settings.style).toBe("list");

    localStorage.clear();
  });

  it("resetChat clears chat in storage but keeps diaries and settings", async () => {
    localStorage.clear();
    const { result } = renderHook(() =>
      useChatDiary({
        today: TODAY,
        persist: true,
        initialDiaries: { "2026-04-28": { text: "x", style: "narrative" } },
        initialMessages: [
          { id: "welcome", role: "ai", kind: "welcome", text: "환영" },
          { id: "u1", role: "user", kind: "user", text: "old" },
        ],
      }),
    );
    await act(async () => {});

    act(() => result.current.resetChat());
    await act(async () => {});

    const persistedChat = JSON.parse(localStorage.getItem("chatdiary:chat") ?? "[]");
    expect(persistedChat).toHaveLength(1);
    expect(persistedChat[0].kind).toBe("welcome");

    const persistedDiaries = JSON.parse(localStorage.getItem("chatdiary:diaries") ?? "{}");
    expect(persistedDiaries["2026-04-28"]).toBeDefined();
    localStorage.clear();
  });
});

describe("useChatDiary — delete + edit + setStyle + resetChat", () => {
  it("deleteDiary removes the entry and updates totalDays", async () => {
    const { result } = renderHook(() =>
      useChatDiary({
        today: TODAY,
        persist: false,
        initialDiaries: { "2026-04-28": { text: "x", style: "narrative" } },
      }),
    );
    expect(result.current.totalDays).toBe(1);
    act(() => result.current.deleteDiary("2026-04-28"));
    expect(result.current.totalDays).toBe(0);
  });

  it("editDiary replaces text but keeps style", () => {
    const { result } = renderHook(() =>
      useChatDiary({
        today: TODAY,
        persist: false,
        initialDiaries: { "2026-04-28": { text: "old", style: "list" } },
      }),
    );
    act(() => result.current.editDiary("2026-04-28", "new"));
    expect(result.current.diaries["2026-04-28"]).toEqual({ text: "new", style: "list" });
  });

  it("setStyle changes the active style for next send", () => {
    const { result } = renderHook(() => useChatDiary({ today: TODAY, persist: false }));
    act(() => result.current.setStyle("list"));
    expect(result.current.settings.style).toBe("list");
  });

  it("resetChat keeps welcome only; diaries unchanged", () => {
    const { result } = renderHook(() =>
      useChatDiary({
        today: TODAY,
        persist: false,
        initialDiaries: { "2026-04-28": { text: "x", style: "narrative" } },
        initialMessages: [
          { id: "welcome", role: "ai", kind: "welcome", text: "환영" },
          { id: "u1", role: "user", kind: "user", text: "old" },
        ],
      }),
    );
    act(() => result.current.resetChat());
    expect(result.current.messages.map((m) => m.kind)).toEqual(["welcome"]);
    expect(result.current.diaries["2026-04-28"]).toBeDefined();
  });
});
