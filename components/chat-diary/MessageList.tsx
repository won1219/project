"use client";

import { useEffect, useRef } from "react";
import type { ChatMessage, DiaryMap } from "@/types/diary";
import { WelcomeBubble } from "./bubbles/WelcomeBubble";
import { UserBubble } from "./bubbles/UserBubble";
import { InfoBubble } from "./bubbles/InfoBubble";
import { ThinkingBubble } from "./bubbles/ThinkingBubble";
import { ErrorBubble } from "./bubbles/ErrorBubble";
import { PreviewBubble } from "./bubbles/PreviewBubble";
import { QueuedBubble } from "./bubbles/QueuedBubble";

interface MessageListProps {
  messages: ChatMessage[];
  diaries: DiaryMap;
  onSave: (m: ChatMessage) => void;
  onRegenerate: (m: ChatMessage) => void;
}

export function MessageList({ messages, diaries, onSave, onRegenerate }: MessageListProps) {
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    // Depend on the full array so kind/text replacements (thinking → preview,
    // thinking → error, etc.) also trigger a scroll-to-bottom.
    if (ref.current) ref.current.scrollTop = ref.current.scrollHeight;
  }, [messages]);

  return (
    <div
      ref={ref}
      data-testid="message-list"
      className="flex flex-1 flex-col gap-4 overflow-y-auto px-5 py-5"
    >
      {messages.map((m) => {
        if (m.kind === "welcome") {
          return (
            <WelcomeBubble
              key={m.id}
              text={m.text ?? ""}
              hint="Enter를 누르면 일기 카드를 미리 보여드려요. 마음에 들면 [저장하기]를 눌러주세요."
            />
          );
        }
        if (m.kind === "user") {
          return <UserBubble key={m.id} text={m.text ?? ""} />;
        }
        if (m.kind === "info") {
          return <InfoBubble key={m.id} text={m.text ?? ""} />;
        }
        if (m.kind === "thinking") {
          return <ThinkingBubble key={m.id} />;
        }
        if (m.kind === "queued" && m.retryAt) {
          return <QueuedBubble key={m.id} retryAt={m.retryAt} attemptCount={m.attemptCount} />;
        }
        if (m.kind === "error") {
          return (
            <ErrorBubble
              key={m.id}
              text={m.text ?? ""}
              onRetry={m.sourceText ? () => onRegenerate(m) : undefined}
            />
          );
        }
        if (m.kind === "preview" && m.date) {
          return (
            <PreviewBubble
              key={m.id}
              date={m.date}
              text={m.text ?? ""}
              saved={diaries[m.date]?.text === m.text}
              onSave={() => onSave(m)}
              onRegenerate={() => onRegenerate(m)}
            />
          );
        }
        return null;
      })}
    </div>
  );
}
