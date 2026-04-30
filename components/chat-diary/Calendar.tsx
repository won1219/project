"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { fmtKey } from "@/lib/date";
import type { DiaryMap } from "@/types/diary";

const DOW = ["일", "월", "화", "수", "목", "금", "토"] as const;

interface CalendarProps {
  today: Date;
  diaries: DiaryMap;
  selectedKey?: string | null;
  onSelect: (date: Date) => void;
}

interface Cell {
  day: number;
  date: Date;
  mute: boolean;
}

function buildCells(year: number, month: number): Cell[] {
  const first = new Date(year, month, 1);
  const startWeekday = first.getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const prevDays = new Date(year, month, 0).getDate();
  const cells: Cell[] = [];

  for (let i = 0; i < startWeekday; i++) {
    const day = prevDays - startWeekday + 1 + i;
    cells.push({ day, date: new Date(year, month - 1, day), mute: true });
  }
  for (let d = 1; d <= daysInMonth; d++) {
    cells.push({ day: d, date: new Date(year, month, d), mute: false });
  }
  while (cells.length % 7 !== 0) {
    const offset = cells.length - (startWeekday + daysInMonth) + 1;
    cells.push({ day: offset, date: new Date(year, month + 1, offset), mute: true });
  }
  return cells;
}

export function Calendar({ today, diaries, selectedKey, onSelect }: CalendarProps) {
  const [view, setView] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1));
  const year = view.getFullYear();
  const month = view.getMonth();
  const cells = buildCells(year, month);
  const todayKey = fmtKey(today);
  const totalDays = Object.keys(diaries).length;

  return (
    <div className="rounded-xl border bg-card p-3.5">
      <div className="mb-2.5 flex items-center justify-between">
        <button
          type="button"
          onClick={() => setView(new Date(year, month - 1, 1))}
          aria-label="이전 달"
          className="flex size-7 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground"
        >
          <ChevronLeft className="size-4" />
        </button>
        <div className="flex flex-col items-center leading-tight">
          <span className="text-[11px] tracking-wider text-muted-foreground">{year}</span>
          <span className="text-base font-semibold tracking-tight">{month + 1}월</span>
        </div>
        <button
          type="button"
          onClick={() => setView(new Date(year, month + 1, 1))}
          aria-label="다음 달"
          className="flex size-7 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground"
        >
          <ChevronRight className="size-4" />
        </button>
      </div>

      <div className="mb-1 grid grid-cols-7 gap-0.5">
        {DOW.map((d, i) => (
          <div
            key={d}
            className={cn(
              "py-1 text-center text-[10px] tracking-wider text-muted-foreground",
              i === 0 && "text-destructive",
            )}
          >
            {d}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-0.5">
        {cells.map((c, i) => {
          const k = fmtKey(c.date);
          const has = !!diaries[k];
          const isToday = k === todayKey;
          const isSel = selectedKey === k;
          return (
            <button
              type="button"
              key={i}
              onClick={() => onSelect(c.date)}
              data-testid={`cal-cell-${k}`}
              aria-label={`${c.date.getMonth() + 1}월 ${c.date.getDate()}일${has ? " (일기 있음)" : ""}`}
              className={cn(
                "relative flex aspect-square flex-col items-center justify-center rounded-lg border border-transparent text-[13px] transition-colors",
                c.mute && "text-muted-foreground/45",
                !c.mute && "hover:bg-accent",
                has && "font-semibold",
                isToday && "bg-foreground text-background hover:bg-foreground hover:text-background font-bold",
                isSel && !isToday && "border-foreground bg-accent",
              )}
            >
              <span className="leading-none">{c.day}</span>
              {has && (
                <span
                  data-testid={`cal-dot-${k}`}
                  className={cn(
                    "mt-1 size-1 rounded-full",
                    isToday ? "bg-background" : "bg-foreground",
                  )}
                />
              )}
            </button>
          );
        })}
      </div>

      <div className="mt-3 flex items-center gap-1.5 border-t border-dashed pt-2.5 text-[11px] text-muted-foreground">
        <span className="size-1 rounded-full bg-foreground" aria-hidden />
        <span>일기 있음</span>
        <span className="flex-1" />
        <span>{totalDays}일 작성</span>
      </div>
    </div>
  );
}
