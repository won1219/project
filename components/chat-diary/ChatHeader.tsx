"use client";

import type { DiaryStyle } from "@/types/diary";
import { fmtKorFull } from "@/lib/date";

const STYLE_LABEL: Record<DiaryStyle, string> = {
  conversational: "대화식",
  narrative: "서술식",
  list: "나열식",
  emotion: "감정 일기",
  gratitude: "감사 일기",
};

interface ChatHeaderProps {
  today: Date;
  style: DiaryStyle;
}

export function ChatHeader({ today, style }: ChatHeaderProps) {
  return (
    <div className="flex items-center justify-between gap-4 border-b px-5 py-4">
      <div>
        <div className="text-sm font-semibold tracking-tight">{fmtKorFull(today)}</div>
        <div className="mt-0.5 text-xs text-muted-foreground">오늘 있었던 일을 들려주세요</div>
      </div>
      <div className="inline-flex items-center gap-1.5 rounded-full border bg-accent px-2.5 py-1 text-xs font-medium">
        <span className="size-1.5 rounded-full bg-foreground" aria-hidden />
        {STYLE_LABEL[style]}으로 정리 중
      </div>
    </div>
  );
}
