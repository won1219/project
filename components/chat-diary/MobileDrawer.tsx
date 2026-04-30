"use client";

import { Calendar as CalendarIcon } from "lucide-react";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Calendar } from "./Calendar";
import type { DiaryMap } from "@/types/diary";

interface MobileDrawerProps {
  today: Date;
  diaries: DiaryMap;
  selectedKey?: string | null;
  onSelect: (date: Date) => void;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function MobileDrawer({
  today,
  diaries,
  selectedKey,
  onSelect,
  open,
  onOpenChange,
}: MobileDrawerProps) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetTrigger asChild>
        <Button
          variant="outline"
          className="fixed bottom-4 right-4 z-30 shadow-md md:hidden"
          size="sm"
          aria-label="달력 보기"
        >
          <CalendarIcon data-icon="inline-start" />
          달력
        </Button>
      </SheetTrigger>
      <SheetContent side="bottom" className="rounded-t-2xl">
        <SheetHeader>
          <SheetTitle>달력</SheetTitle>
        </SheetHeader>
        <div className="px-4 pb-6">
          <Calendar
            today={today}
            diaries={diaries}
            selectedKey={selectedKey}
            onSelect={(d) => {
              onSelect(d);
              onOpenChange(false);
            }}
          />
        </div>
      </SheetContent>
    </Sheet>
  );
}
