import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Calendar } from "./Calendar";

const TODAY = new Date(2026, 3, 30); // 2026-04-30 (Thu)

describe("Calendar", () => {
  it("renders the current month header and weekdays", () => {
    render(<Calendar today={TODAY} diaries={{}} onSelect={() => {}} />);
    expect(screen.getByText("2026")).toBeInTheDocument();
    expect(screen.getByText("4월")).toBeInTheDocument();
    expect(screen.getByText("일")).toBeInTheDocument();
    expect(screen.getByText("토")).toBeInTheDocument();
  });

  it("shows no dots when diaries is empty", () => {
    render(<Calendar today={TODAY} diaries={{}} onSelect={() => {}} />);
    expect(screen.queryByTestId(/cal-dot-/)).toBeNull();
    expect(screen.getByText("0일 작성")).toBeInTheDocument();
  });

  it("renders dots only on dates that have diaries", () => {
    render(
      <Calendar
        today={TODAY}
        diaries={{ "2026-04-28": { text: "x", style: "narrative" } }}
        onSelect={() => {}}
      />,
    );
    expect(screen.getByTestId("cal-dot-2026-04-28")).toBeInTheDocument();
    expect(screen.queryByTestId("cal-dot-2026-04-29")).toBeNull();
    expect(screen.getByText("1일 작성")).toBeInTheDocument();
  });

  it("calls onSelect for any clicked cell — including dates without a diary (T13 routes empty modal)", async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    render(<Calendar today={TODAY} diaries={{}} onSelect={onSelect} />);

    await user.click(screen.getByTestId("cal-cell-2026-04-15"));
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(onSelect.mock.calls[0]?.[0]).toBeInstanceOf(Date);
  });

  it("month navigation moves the view forward and back", async () => {
    const user = userEvent.setup();
    render(<Calendar today={TODAY} diaries={{}} onSelect={() => {}} />);

    await user.click(screen.getByLabelText("다음 달"));
    expect(screen.getByText("5월")).toBeInTheDocument();

    await user.click(screen.getByLabelText("이전 달"));
    await user.click(screen.getByLabelText("이전 달"));
    expect(screen.getByText("3월")).toBeInTheDocument();
  });

  it("highlights today's cell distinctly", () => {
    render(<Calendar today={TODAY} diaries={{}} onSelect={() => {}} />);
    const cell = screen.getByTestId("cal-cell-2026-04-30");
    expect(cell.className).toMatch(/bg-foreground/);
  });
});
