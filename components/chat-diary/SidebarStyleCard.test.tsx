import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { SidebarStyleCard } from "./SidebarStyleCard";

describe("SidebarStyleCard", () => {
  it("renders the current style label and description", () => {
    render(<SidebarStyleCard style="narrative" onChange={() => {}} />);
    expect(screen.getByText("서술식")).toBeInTheDocument();
    expect(screen.getByText("오늘은 …했다")).toBeInTheDocument();
  });

  it("invokes onChange when 변경 is clicked", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<SidebarStyleCard style="narrative" onChange={onChange} />);
    await user.click(screen.getByRole("button", { name: "변경" }));
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it("reflects style switches", () => {
    render(<SidebarStyleCard style="list" onChange={() => {}} />);
    expect(screen.getByText("나열식")).toBeInTheDocument();
  });
});
