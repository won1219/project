import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { ChatHeader } from "./ChatHeader";

describe("ChatHeader", () => {
  it("shows today's full Korean date and the current style chip", () => {
    render(<ChatHeader today={new Date(2026, 3, 30)} style="narrative" />);
    expect(screen.getByText("2026년 4월 30일 (목)")).toBeInTheDocument();
    expect(screen.getByText("서술식으로 정리 중")).toBeInTheDocument();
  });

  it("updates the chip label when style changes", () => {
    render(<ChatHeader today={new Date(2026, 3, 30)} style="list" />);
    expect(screen.getByText("나열식으로 정리 중")).toBeInTheDocument();
  });
});
