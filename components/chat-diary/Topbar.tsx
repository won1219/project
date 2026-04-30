"use client";

import { BookHeart, RotateCcw, Settings } from "lucide-react";
import { Button } from "@/components/ui/button";

interface TopbarProps {
  onResetChat: () => void;
  onOpenSettings: () => void;
  canReset?: boolean;
}

export function Topbar({ onResetChat, onOpenSettings, canReset = true }: TopbarProps) {
  return (
    <header className="flex items-center justify-between gap-4">
      <div className="flex items-center gap-3">
        <div className="flex size-10 items-center justify-center rounded-xl border bg-card">
          <BookHeart className="size-5" />
        </div>
        <div className="flex flex-col leading-tight">
          <span className="text-base font-bold tracking-tight">chat diary</span>
          <span className="text-xs text-muted-foreground">말하면 일기가 되는 곳</span>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={onResetChat}
          disabled={!canReset}
          aria-label="대화 초기화"
        >
          <RotateCcw data-icon="inline-start" />
          대화 초기화
        </Button>
        <Button variant="ghost" size="icon" onClick={onOpenSettings} aria-label="설정">
          <Settings />
        </Button>
      </div>
    </header>
  );
}
