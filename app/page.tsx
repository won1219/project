"use client";

import { useState } from "react";
import { Topbar } from "@/components/chat-diary/Topbar";
import { SidebarStats } from "@/components/chat-diary/SidebarStats";
import { SidebarStyleCard } from "@/components/chat-diary/SidebarStyleCard";
import { ChatHeader } from "@/components/chat-diary/ChatHeader";
import { Calendar } from "@/components/chat-diary/Calendar";
import { now } from "@/lib/clock";
import { DEFAULT_SETTINGS } from "@/types/diary";

export default function Page() {
  const [today] = useState(() => now());
  const [settings] = useState(DEFAULT_SETTINGS);

  return (
    <div className="mx-auto min-h-screen max-w-6xl px-6 py-7">
      <Topbar onResetChat={() => {}} onOpenSettings={() => {}} canReset={false} />

      <main className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-[280px_1fr]">
        <aside className="hidden flex-col gap-3 md:flex">
          <SidebarStats totalDays={0} streakDays={0} />
          <Calendar today={today} diaries={{}} onSelect={() => {}} />
          <SidebarStyleCard style={settings.style} onChange={() => {}} />
        </aside>

        <section className="overflow-hidden rounded-xl border bg-card">
          <ChatHeader today={today} style={settings.style} />
          <div className="flex min-h-[480px] flex-col items-center justify-center px-5 py-10 text-sm text-muted-foreground">
            안녕하세요! 오늘 있었던 일을 편하게 들려주세요.
          </div>
        </section>
      </main>
    </div>
  );
}
