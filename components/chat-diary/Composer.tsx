"use client";

import { forwardRef, type KeyboardEvent } from "react";
import { Send } from "lucide-react";
import { cn } from "@/lib/utils";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";

const HINTS = [
  "어제 도서관에서 책을 읽었어",
  "오늘 회의에서 발표했어. 긴장됐지만 잘 마쳤고 저녁엔 치킨 먹음",
  "내일 회의가 있을 거야 너무 기대돼",
] as const;

interface ComposerProps {
  value: string;
  onChange: (next: string) => void;
  onSend: () => void;
  disabled?: boolean;
  showHints?: boolean;
}

export const Composer = forwardRef<HTMLTextAreaElement, ComposerProps>(function Composer(
  { value, onChange, onSend, disabled = false, showHints = true },
  ref,
) {
  const canSend = value.trim().length > 0 && !disabled;

  function handleKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (canSend) onSend();
    }
  }

  return (
    <div className="border-t bg-background px-4 py-3">
      <div
        className={cn(
          "flex items-end gap-2 rounded-2xl border bg-background px-3 py-2 transition-colors",
          "focus-within:border-foreground",
        )}
      >
        <Textarea
          ref={ref}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="오늘 있었던 일을 편하게 적어주세요…"
          rows={1}
          disabled={disabled}
          aria-label="일기 입력"
          className="min-h-9 max-h-40 flex-1 resize-none border-0 bg-transparent px-1 py-1.5 shadow-none focus-visible:ring-0 dark:bg-transparent"
        />
        <Button
          type="button"
          size="icon"
          onClick={() => canSend && onSend()}
          disabled={!canSend}
          aria-label="전송"
        >
          <Send />
        </Button>
      </div>
      {showHints && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {HINTS.map((h, i) => (
            <button
              key={i}
              type="button"
              onClick={() => onChange(h)}
              className="rounded-full border bg-muted px-2.5 py-1 text-xs text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            >
              {h.length > 16 ? h.slice(0, 14) + "…" : h}
            </button>
          ))}
        </div>
      )}
    </div>
  );
});
