"use client";

import { useEffect, useState } from "react";
import { Clock } from "lucide-react";
import { Avatar } from "./Avatar";

interface QueuedBubbleProps {
  retryAt: number;
}

export function QueuedBubble({ retryAt }: QueuedBubbleProps) {
  const [secondsLeft, setSecondsLeft] = useState(() =>
    Math.max(0, Math.ceil((retryAt - Date.now()) / 1000)),
  );

  useEffect(() => {
    const tick = () => {
      setSecondsLeft(Math.max(0, Math.ceil((retryAt - Date.now()) / 1000)));
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [retryAt]);

  return (
    <div className="flex items-end gap-2.5">
      <Avatar />
      <div className="inline-flex items-center gap-2 rounded-2xl rounded-bl-sm border bg-muted px-3.5 py-2.5 text-xs text-muted-foreground">
        <Clock className="size-3.5" aria-hidden />
        <span>
          AI 사용량이 잠깐 몰렸어요. 약 <strong className="font-semibold tabular-nums">{secondsLeft}초</strong> 후 자동으로 다시 시도합니다…
        </span>
      </div>
    </div>
  );
}
