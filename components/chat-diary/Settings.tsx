"use client";

import { Settings as SettingsIcon } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { DiaryStyle } from "@/types/diary";

const STYLE_LIST: Array<{
  key: DiaryStyle;
  label: string;
  desc: string;
  isDefault?: boolean;
}> = [
  { key: "conversational", label: "대화식", desc: "일기장아, 오늘은…" },
  { key: "narrative", label: "서술식", desc: "오늘은 …했다", isDefault: true },
  { key: "list", label: "나열식", desc: "- 회의 발표 / - 치킨" },
  { key: "emotion", label: "감정 일기", desc: "오늘 느낀 감정 중심" },
  { key: "gratitude", label: "감사 일기", desc: "감사한 일 세 가지" },
];

interface SettingsProps {
  open: boolean;
  style: DiaryStyle;
  onChange: (next: DiaryStyle) => void;
  onClose: () => void;
}

export function Settings({ open, style, onChange, onClose }: SettingsProps) {
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base">
            <SettingsIcon className="size-4" />
            설정
          </DialogTitle>
          <DialogDescription>
            새로 작성하는 일기에만 적용됩니다.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
            일기 스타일
          </div>
          <RadioGroup
            value={style}
            onValueChange={(v) => onChange(v as DiaryStyle)}
            className="gap-2"
          >
            {STYLE_LIST.map((s) => (
              <Label
                key={s.key}
                htmlFor={`style-${s.key}`}
                className={
                  "flex cursor-pointer items-start gap-3 rounded-lg border px-3 py-2.5 transition-colors hover:bg-accent " +
                  (style === s.key ? "border-foreground bg-accent" : "")
                }
              >
                <RadioGroupItem value={s.key} id={`style-${s.key}`} className="mt-0.5" />
                <div className="flex-1">
                  <div className="flex items-center gap-1.5 text-sm font-medium">
                    {s.label}
                    {s.isDefault && (
                      <Badge variant="secondary" className="text-[10px]">
                        기본
                      </Badge>
                    )}
                  </div>
                  <div className="text-xs text-muted-foreground">{s.desc}</div>
                </div>
              </Label>
            ))}
          </RadioGroup>
        </div>

        <DialogFooter>
          <Button onClick={onClose}>완료</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
