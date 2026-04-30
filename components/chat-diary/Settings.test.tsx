import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Settings } from "./Settings";

describe("Settings", () => {
  it("renders 5 style options with descriptions and a 기본 badge on narrative", () => {
    render(<Settings open style="narrative" onChange={() => {}} onClose={() => {}} />);
    expect(screen.getByText("대화식")).toBeInTheDocument();
    expect(screen.getByText("서술식")).toBeInTheDocument();
    expect(screen.getByText("나열식")).toBeInTheDocument();
    expect(screen.getByText("감정 일기")).toBeInTheDocument();
    expect(screen.getByText("감사 일기")).toBeInTheDocument();
    expect(screen.getByText("기본")).toBeInTheDocument();
  });

  it("clicking a style option calls onChange with that key", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Settings open style="narrative" onChange={onChange} onClose={() => {}} />);
    await user.click(screen.getByText("나열식"));
    expect(onChange).toHaveBeenCalledWith("list");
  });

  it("[완료] button calls onClose", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(<Settings open style="narrative" onChange={() => {}} onClose={onClose} />);
    await user.click(screen.getByRole("button", { name: "완료" }));
    expect(onClose).toHaveBeenCalled();
  });

  it("renders nothing visible when closed", () => {
    render(<Settings open={false} style="narrative" onChange={() => {}} onClose={() => {}} />);
    expect(screen.queryByText("일기 스타일")).toBeNull();
  });
});
