import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { SidebarStats } from "./SidebarStats";

describe("SidebarStats", () => {
  it("renders both stats with values and labels", () => {
    render(<SidebarStats totalDays={0} streakDays={0} />);
    expect(screen.getByText("기록한 날")).toBeInTheDocument();
    expect(screen.getByText("연속 기록")).toBeInTheDocument();
    const zeros = screen.getAllByText("0");
    expect(zeros.length).toBe(2);
  });

  it("displays non-zero values", () => {
    render(<SidebarStats totalDays={5} streakDays={3} />);
    expect(screen.getByText("5")).toBeInTheDocument();
    expect(screen.getByText("3")).toBeInTheDocument();
  });
});
