import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MessageList } from "./MessageList";
import type { ChatMessage, DiaryMap } from "@/types/diary";

function setup(messages: ChatMessage[], diaries: DiaryMap = {}) {
  const onSave = vi.fn();
  const onRegenerate = vi.fn();
  render(
    <MessageList
      messages={messages}
      diaries={diaries}
      onSave={onSave}
      onRegenerate={onRegenerate}
    />,
  );
  return { onSave, onRegenerate };
}

describe("MessageList — bubble kinds", () => {
  it("renders a welcome bubble with hint copy", () => {
    setup([
      { id: "w", role: "ai", kind: "welcome", text: "안녕하세요! 오늘 있었던 일을 편하게 들려주세요." },
    ]);
    expect(
      screen.getByText("안녕하세요! 오늘 있었던 일을 편하게 들려주세요."),
    ).toBeInTheDocument();
    expect(screen.getByText(/Enter를 누르면 일기 카드를 미리/)).toBeInTheDocument();
  });

  it("renders a user bubble", () => {
    setup([{ id: "u", role: "user", kind: "user", text: "오늘 회의 발표했어" }]);
    expect(screen.getByText("오늘 회의 발표했어")).toBeInTheDocument();
  });

  it("renders an info bubble", () => {
    setup([
      { id: "i", role: "ai", kind: "info", text: "일기에 쓸 만한 일이 있으면 들려주세요" },
    ]);
    expect(
      screen.getByText("일기에 쓸 만한 일이 있으면 들려주세요"),
    ).toBeInTheDocument();
  });

  it("renders a thinking bubble", () => {
    setup([{ id: "t", role: "ai", kind: "thinking" }]);
    expect(screen.getByText("일기로 정리 중…")).toBeInTheDocument();
  });

  it("renders an error bubble with retry hint", () => {
    setup([{ id: "e", role: "ai", kind: "error", text: "응답을 가져오지 못했어요" }]);
    expect(screen.getByText("응답을 가져오지 못했어요")).toBeInTheDocument();
    expect(screen.getByText("잠시 후 다시 시도해주세요.")).toBeInTheDocument();
  });
});

describe("MessageList — preview bubble", () => {
  const previewMsg: ChatMessage = {
    id: "p",
    role: "ai",
    kind: "preview",
    date: "2026-04-30",
    style: "narrative",
    text: "오늘은 회의에서 발표를 했다. 떨렸지만 잘 마쳤다.",
  };

  it("shows the date label, body, and action buttons when not saved", () => {
    setup([previewMsg]);
    expect(screen.getByText("4월 30일 일기")).toBeInTheDocument();
    expect(screen.getByText(/오늘은 회의에서 발표를 했다/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /저장하기/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /다시 써줘/ })).toBeInTheDocument();
  });

  it("calls onSave and onRegenerate", async () => {
    const user = userEvent.setup();
    const { onSave, onRegenerate } = setup([previewMsg]);
    await user.click(screen.getByRole("button", { name: /저장하기/ }));
    await user.click(screen.getByRole("button", { name: /다시 써줘/ }));
    expect(onSave).toHaveBeenCalledWith(previewMsg);
    expect(onRegenerate).toHaveBeenCalledWith(previewMsg);
  });

  it("replaces buttons with 저장됨 tag when diary text matches", () => {
    setup([previewMsg], {
      "2026-04-30": { text: previewMsg.text!, style: "narrative" },
    });
    expect(screen.getByText(/저장됨 · 달력에서 확인하세요/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /저장하기/ })).toBeNull();
  });

  it("preserves per-message saved state independently for multi-card S5 flow", () => {
    const messages: ChatMessage[] = [
      { ...previewMsg, id: "a", date: "2026-04-28" },
      { ...previewMsg, id: "b", date: "2026-04-29" },
      { ...previewMsg, id: "c", date: "2026-04-30" },
    ];
    // only the middle card is reflected in diaries
    setup(messages, { "2026-04-29": { text: previewMsg.text!, style: "narrative" } });
    expect(screen.getAllByRole("button", { name: /저장하기/ })).toHaveLength(2);
    expect(screen.getByText(/저장됨 · 달력에서 확인하세요/)).toBeInTheDocument();
  });
});
