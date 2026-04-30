"use client";

import { Card } from "@/components/ui/card";
import type { DiaryStyle } from "@/types/diary";

const STYLE_INFO: Record<DiaryStyle, { label: string; desc: string }> = {
  conversational: { label: "대화식", desc: "일기장아, 오늘은…" },
  narrative: { label: "서술식", desc: "오늘은 …했다" },
  list: { label: "나열식", desc: "- 회의 발표 / - 치킨" },
  emotion: { label: "감정 일기", desc: "오늘 느낀 감정 중심" },
  gratitude: { label: "감사 일기", desc: "감사한 일 세 가지" },
};

interface SidebarStyleCardProps {
  style: DiaryStyle;
  onChange: () => void;
}

export function SidebarStyleCard({ style, onChange }: SidebarStyleCardProps) {
  const info = STYLE_INFO[style];
  return (
    <Card className="px-4 py-3 gap-1">
      <div className="flex items-baseline justify-between">
        <span className="text-xs text-muted-foreground">현재 스타일</span>
        <button
          type="button"
          onClick={onChange}
          className="text-xs text-muted-foreground underline underline-offset-2 hover:text-foreground"
        >
          변경
        </button>
      </div>
      <div className="text-base font-semibold tracking-tight">{info.label}</div>
      <div className="text-xs text-muted-foreground">{info.desc}</div>
    </Card>
  );
}
