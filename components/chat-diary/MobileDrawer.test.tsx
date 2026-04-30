import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MobileDrawer } from "./MobileDrawer";

const TODAY = new Date(2026, 3, 30);

function setup(open = false, onOpenChange?: (o: boolean) => void) {
  const onSelect = vi.fn();
  const handler = onOpenChange ?? vi.fn();
  render(
    <MobileDrawer
      today={TODAY}
      diaries={{ "2026-04-28": { text: "x", style: "narrative" } }}
      onSelect={onSelect}
      open={open}
      onOpenChange={handler}
    />,
  );
  return { onSelect, handler };
}

describe("MobileDrawer", () => {
  it("renders an FAB labeled 달력 보기", () => {
    setup();
    expect(screen.getByLabelText("달력 보기")).toBeInTheDocument();
  });

  it("FAB click toggles open state", async () => {
    const user = userEvent.setup();
    const { handler } = setup(false);
    await user.click(screen.getByLabelText("달력 보기"));
    expect(handler).toHaveBeenCalledWith(true);
  });

  it("when open=true, calendar with diary dot is rendered inside the sheet", () => {
    setup(true);
    expect(screen.getByTestId("cal-dot-2026-04-28")).toBeInTheDocument();
  });

  it("selecting a date calls onSelect and closes the drawer", async () => {
    const user = userEvent.setup();
    const { onSelect, handler } = setup(true);
    await user.click(screen.getByTestId("cal-cell-2026-04-28"));
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(handler).toHaveBeenCalledWith(false);
  });
});
