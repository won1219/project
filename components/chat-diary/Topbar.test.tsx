import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Topbar } from "./Topbar";

describe("Topbar", () => {
  it("renders brand and tagline", () => {
    render(<Topbar onResetChat={() => {}} onOpenSettings={() => {}} />);
    expect(screen.getByText("chat diary")).toBeInTheDocument();
    expect(screen.getByText("말하면 일기가 되는 곳")).toBeInTheDocument();
  });

  it("calls onResetChat when 대화 초기화 is clicked", async () => {
    const user = userEvent.setup();
    const onReset = vi.fn();
    render(<Topbar onResetChat={onReset} onOpenSettings={() => {}} />);
    await user.click(screen.getByRole("button", { name: "대화 초기화" }));
    expect(onReset).toHaveBeenCalledTimes(1);
  });

  it("calls onOpenSettings when 설정 is clicked", async () => {
    const user = userEvent.setup();
    const onOpen = vi.fn();
    render(<Topbar onResetChat={() => {}} onOpenSettings={onOpen} />);
    await user.click(screen.getByRole("button", { name: "설정" }));
    expect(onOpen).toHaveBeenCalledTimes(1);
  });
});
