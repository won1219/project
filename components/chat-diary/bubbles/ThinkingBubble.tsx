import { Avatar } from "./Avatar";

export function ThinkingBubble() {
  return (
    <div className="flex items-end gap-2.5">
      <Avatar />
      <div className="inline-flex items-center gap-2 rounded-2xl rounded-bl-sm border bg-muted px-3.5 py-2.5 text-xs text-muted-foreground">
        <span className="inline-flex gap-1" aria-hidden>
          <span className="size-1.5 animate-pulse rounded-full bg-muted-foreground [animation-delay:0ms]" />
          <span className="size-1.5 animate-pulse rounded-full bg-muted-foreground [animation-delay:150ms]" />
          <span className="size-1.5 animate-pulse rounded-full bg-muted-foreground [animation-delay:300ms]" />
        </span>
        <span>일기로 정리 중…</span>
      </div>
    </div>
  );
}
