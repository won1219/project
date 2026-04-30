"use client";

import { useState } from "react";
import { Topbar } from "@/components/chat-diary/Topbar";
import { SidebarStats } from "@/components/chat-diary/SidebarStats";
import { SidebarStyleCard } from "@/components/chat-diary/SidebarStyleCard";
import { ChatHeader } from "@/components/chat-diary/ChatHeader";
import { Calendar } from "@/components/chat-diary/Calendar";
import { Composer } from "@/components/chat-diary/Composer";
import { MessageList } from "@/components/chat-diary/MessageList";
import { useChatDiary } from "@/hooks/useChatDiary";
import { now } from "@/lib/clock";

export default function Page() {
  const [today] = useState(() => now());
  const [draft, setDraft] = useState("");

  const diary = useChatDiary({ today });

  async function handleSend() {
    const text = draft.trim();
    if (!text) return;
    setDraft("");
    await diary.send(text);
  }

  return (
    <div className="mx-auto min-h-screen max-w-6xl px-6 py-7">
      <Topbar
        onResetChat={() => diary.resetChat()}
        onOpenSettings={() => {}}
        canReset={diary.messages.length > 1}
      />

      <main className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-[280px_1fr]">
        <aside className="hidden flex-col gap-3 md:flex">
          <SidebarStats totalDays={diary.totalDays} streakDays={diary.streakDays} />
          <Calendar today={today} diaries={diary.diaries} onSelect={() => {}} />
          <SidebarStyleCard style={diary.settings.style} onChange={() => {}} />
        </aside>

        <section className="flex min-h-[640px] flex-col overflow-hidden rounded-xl border bg-card">
          <ChatHeader today={today} style={diary.settings.style} />
          <MessageList
            messages={diary.messages}
            savedIds={diary.savedIds}
            onSave={diary.save}
            onRegenerate={diary.regenerate}
          />
          <Composer
            value={draft}
            onChange={setDraft}
            onSend={handleSend}
            disabled={diary.thinking}
          />
        </section>
      </main>
    </div>
  );
}
