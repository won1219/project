import { describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { DiaryDetail } from "./DiaryDetail";

const DATE = new Date(2026, 3, 28); // 2026-04-28 (Tue)
const SAMPLE = {
  text: "오늘은 도서관에서 책을 읽었다.",
  style: "narrative" as const,
};

function setup(overrides: Partial<React.ComponentProps<typeof DiaryDetail>> = {}) {
  const onClose = vi.fn();
  const onEditSave = vi.fn();
  const onDelete = vi.fn();
  const onComposeForDate = vi.fn();
  render(
    <DiaryDetail
      date={DATE}
      diary={SAMPLE}
      onClose={onClose}
      onEditSave={onEditSave}
      onDelete={onDelete}
      onComposeForDate={onComposeForDate}
      {...overrides}
    />,
  );
  return { onClose, onEditSave, onDelete, onComposeForDate };
}

describe("DiaryDetail — view (S10)", () => {
  it("shows full Korean date in the title", () => {
    setup();
    expect(screen.getByText("2026년 4월 28일 (화)")).toBeInTheDocument();
  });

  it("renders the diary body and edit/delete buttons", () => {
    setup();
    expect(screen.getByText(SAMPLE.text)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /편집/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /삭제/ })).toBeInTheDocument();
  });
});

describe("DiaryDetail — empty modal (S11)", () => {
  it("shows the empty-state copy and a 'compose for this date' shortcut", async () => {
    const user = userEvent.setup();
    const { onComposeForDate, onClose } = setup({ diary: undefined });
    expect(screen.getByText("이 날짜에는 아직 일기가 없어요.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^편집$/ })).toBeNull();
    expect(screen.queryByRole("button", { name: /^삭제$/ })).toBeNull();

    const composeBtn = screen.getByRole("button", { name: /채팅으로 들려주기/ });
    await user.click(composeBtn);
    expect(onComposeForDate).toHaveBeenCalledWith(DATE);
    expect(onClose).toHaveBeenCalled();
  });
});

describe("DiaryDetail — edit mode (S12)", () => {
  it("[편집] swaps body for textarea, shows '편집 모드' chip, hides close button", async () => {
    const user = userEvent.setup();
    setup();
    await user.click(screen.getByRole("button", { name: /편집/ }));
    expect(screen.getByText("편집 모드")).toBeInTheDocument();
    expect(screen.getByLabelText("일기 본문 편집")).toBeInTheDocument();
    // dialog close button (the radix one with sr-only "Close") should not be rendered
    const dialog = screen.getByRole("dialog");
    expect(within(dialog).queryByRole("button", { name: "Close" })).toBeNull();
  });

  it("[저장] commits new text and exits edit mode", async () => {
    const user = userEvent.setup();
    const { onEditSave } = setup();
    await user.click(screen.getByRole("button", { name: /편집/ }));
    const ta = screen.getByLabelText("일기 본문 편집") as HTMLTextAreaElement;
    await user.clear(ta);
    await user.type(ta, "수정된 내용");
    await user.click(screen.getByRole("button", { name: /저장/ }));
    expect(onEditSave).toHaveBeenCalledWith("수정된 내용");
    expect(screen.queryByText("편집 모드")).toBeNull();
  });

  it("[취소] discards changes and returns to view mode", async () => {
    const user = userEvent.setup();
    const { onEditSave } = setup();
    await user.click(screen.getByRole("button", { name: /편집/ }));
    const ta = screen.getByLabelText("일기 본문 편집") as HTMLTextAreaElement;
    await user.clear(ta);
    await user.type(ta, "임시");
    await user.click(screen.getByRole("button", { name: /취소/ }));
    expect(onEditSave).not.toHaveBeenCalled();
    expect(screen.queryByText("편집 모드")).toBeNull();
    expect(screen.getByText(SAMPLE.text)).toBeInTheDocument();
  });
});

describe("DiaryDetail — delete confirm (S13)", () => {
  it("[삭제] opens confirm dialog; cancel keeps diary", async () => {
    const user = userEvent.setup();
    const { onDelete, onClose } = setup();
    await user.click(screen.getByRole("button", { name: /^삭제$/ }));
    expect(screen.getByText("정말 삭제할까요?")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "취소" }));
    expect(onDelete).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
  });

  it("confirming deletes and closes the modal", async () => {
    const user = userEvent.setup();
    const { onDelete, onClose } = setup();
    await user.click(screen.getByRole("button", { name: /^삭제$/ }));
    // Find the confirm-dialog's destructive '삭제' (there are two now — outer + confirm)
    const buttons = screen.getAllByRole("button", { name: "삭제" });
    await user.click(buttons[buttons.length - 1]);
    expect(onDelete).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
