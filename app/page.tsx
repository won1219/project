"use client";

import { useEffect, useRef, useState } from "react";
import { Topbar } from "@/components/chat-diary/Topbar";
import { SidebarStats } from "@/components/chat-diary/SidebarStats";
import { SidebarStyleCard } from "@/components/chat-diary/SidebarStyleCard";
import { ChatHeader } from "@/components/chat-diary/ChatHeader";
import { Calendar } from "@/components/chat-diary/Calendar";
import { Composer } from "@/components/chat-diary/Composer";
import { MessageList } from "@/components/chat-diary/MessageList";
import { DiaryDetail } from "@/components/chat-diary/DiaryDetail";
import { Settings } from "@/components/chat-diary/Settings";
import { MobileDrawer } from "@/components/chat-diary/MobileDrawer";
import { useChatDiary } from "@/hooks/useChatDiary";
import { now } from "@/lib/clock";
import { fmtKey, fmtKor } from "@/lib/date";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

export default function Page() {
  const [today] = useState(() => now());
  const [draft, setDraft] = useState("");
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [resetConfirm, setResetConfirm] = useState(false);
  const [mobileCalOpen, setMobileCalOpen] = useState(false);
  const composerRef = useRef<HTMLTextAreaElement>(null);

  // Keyboard-friendly mobile keyboard handling: when the visual viewport
  // shrinks (keyboard up), scroll the latest message into view so it isn't
  // hidden behind the keyboard. (T18 mobile UX criterion.)
  useEffect(() => {
    if (typeof window === "undefined" || !window.visualViewport) return;
    const onResize = () => {
      const list = document.querySelector('[data-testid="message-list"]');
      if (list instanceof HTMLElement) list.scrollTop = list.scrollHeight;
    };
    window.visualViewport.addEventListener("resize", onResize);
    return () => window.visualViewport?.removeEventListener("resize", onResize);
  }, []);

  const diary = useChatDiary({ today, persist: true });

  async function handleSend() {
    const text = draft.trim();
    if (!text) return;
    setDraft("");
    await diary.send(text);
  }

  function handleComposeForDate(date: Date) {
    setDraft(`${fmtKor(date)}에 `);
    setTimeout(() => composerRef.current?.focus(), 0);
  }

  const selectedKey = selectedDate ? fmtKey(selectedDate) : null;
  const selectedDiary = selectedKey ? diary.diaries[selectedKey] : undefined;

  return (
    <div className="mx-auto min-h-screen max-w-6xl px-6 py-7">
      <Topbar
        onResetChat={() => setResetConfirm(true)}
        onOpenSettings={() => setSettingsOpen(true)}
        canReset={diary.messages.length > 1}
      />

      <main className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-[280px_1fr]">
        <aside className="hidden flex-col gap-3 md:flex">
          <SidebarStats totalDays={diary.totalDays} streakDays={diary.streakDays} />
          <Calendar
            today={today}
            diaries={diary.diaries}
            selectedKey={selectedKey}
            onSelect={(d) => setSelectedDate(d)}
          />
          <SidebarStyleCard style={diary.settings.style} onChange={() => setSettingsOpen(true)} />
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
            ref={composerRef}
            value={draft}
            onChange={setDraft}
            onSend={handleSend}
            disabled={diary.thinking}
          />
        </section>
      </main>

      <DiaryDetail
        date={selectedDate}
        diary={selectedDiary}
        onClose={() => setSelectedDate(null)}
        onEditSave={(text) => selectedKey && diary.editDiary(selectedKey, text)}
        onDelete={() => selectedKey && diary.deleteDiary(selectedKey)}
        onComposeForDate={handleComposeForDate}
      />

      <Settings
        open={settingsOpen}
        style={diary.settings.style}
        onChange={diary.setStyle}
        onClose={() => setSettingsOpen(false)}
      />

      <MobileDrawer
        today={today}
        diaries={diary.diaries}
        selectedKey={selectedKey}
        onSelect={(d) => setSelectedDate(d)}
        open={mobileCalOpen}
        onOpenChange={setMobileCalOpen}
      />

      <AlertDialog open={resetConfirm} onOpenChange={setResetConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>대화를 초기화할까요?</AlertDialogTitle>
            <AlertDialogDescription>
              채팅 기록만 비워지고, 저장된 일기는 그대로 유지돼요.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>취소</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                diary.resetChat();
                setResetConfirm(false);
              }}
            >
              초기화
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
