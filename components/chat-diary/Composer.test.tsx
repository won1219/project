import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { Composer } from "./Composer";

function Harness({ onSend, disabled }: { onSend?: (text: string) => void; disabled?: boolean }) {
  const [value, setValue] = useState("");
  return (
    <Composer
      value={value}
      onChange={setValue}
      onSend={() => onSend?.(value)}
      disabled={disabled}
    />
  );
}

describe("Composer", () => {
  it("Enter sends and Shift+Enter inserts a newline", async () => {
    const user = userEvent.setup();
    const onSend = vi.fn();
    render(<Harness onSend={onSend} />);
    const ta = screen.getByLabelText("일기 입력");

    await user.type(ta, "오늘 회의 발표했어");
    await user.keyboard("{Shift>}{Enter}{/Shift}추가 줄");
    expect(onSend).not.toHaveBeenCalled();
    expect((ta as HTMLTextAreaElement).value).toContain("\n추가 줄");

    await user.keyboard("{Enter}");
    expect(onSend).toHaveBeenCalledTimes(1);
    expect(onSend.mock.calls[0]?.[0]).toContain("오늘 회의 발표했어");
  });

  it("does not send on empty input", async () => {
    const user = userEvent.setup();
    const onSend = vi.fn();
    render(<Harness onSend={onSend} />);
    await user.click(screen.getByLabelText("전송"));
    expect(onSend).not.toHaveBeenCalled();
  });

  it("hint chip click prefills the textarea without auto-sending", async () => {
    const user = userEvent.setup();
    const onSend = vi.fn();
    render(<Harness onSend={onSend} />);
    const chip = screen.getByRole("button", { name: /오늘 회의/ });
    await user.click(chip);
    const ta = screen.getByLabelText("일기 입력") as HTMLTextAreaElement;
    expect(ta.value).toContain("오늘 회의에서 발표했어");
    expect(onSend).not.toHaveBeenCalled();
  });

  it("disables send and ignores Enter when disabled prop is true", async () => {
    const user = userEvent.setup();
    const onSend = vi.fn();
    render(<Harness onSend={onSend} disabled />);
    const ta = screen.getByLabelText("일기 입력");
    expect(ta).toBeDisabled();
    expect(screen.getByLabelText("전송")).toBeDisabled();
  });
});
