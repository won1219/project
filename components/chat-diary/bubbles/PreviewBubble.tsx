import { Check, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar } from "./Avatar";
import { fmtKor } from "@/lib/date";

interface PreviewBubbleProps {
  date: string; // YYYY-MM-DD
  text: string;
  saved: boolean;
  onSave: () => void;
  onRegenerate: () => void;
}

export function PreviewBubble({ date, text, saved, onSave, onRegenerate }: PreviewBubbleProps) {
  const [y, m, d] = date.split("-").map(Number);
  const dateObj = new Date(y, m - 1, d);

  return (
    <div className="flex items-end gap-2.5">
      <Avatar />
      <div className="flex max-w-[86%] flex-col gap-2">
        <div className="text-[11px] font-medium tracking-wider text-muted-foreground">
          {fmtKor(dateObj)} 일기
        </div>
        <div className="whitespace-pre-line rounded-2xl border bg-card px-4 py-3 text-sm leading-relaxed shadow-sm">
          {text}
        </div>
        {!saved ? (
          <div className="flex gap-2">
            <Button size="sm" onClick={onSave}>
              <Check data-icon="inline-start" />
              저장하기
            </Button>
            <Button size="sm" variant="outline" onClick={onRegenerate}>
              <RotateCcw data-icon="inline-start" />
              다시 써줘
            </Button>
          </div>
        ) : (
          <div className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
            <Check className="size-3.5" />
            저장됨 · 달력에서 확인하세요
          </div>
        )}
      </div>
    </div>
  );
}
