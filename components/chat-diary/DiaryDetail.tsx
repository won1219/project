"use client";

import { useEffect, useState } from "react";
import { Pencil, Trash2, Check, BookOpen, MessageCircle } from "lucide-react";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
import { buttonVariants } from "@/components/ui/button";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { fmtKor, fmtKorFull } from "@/lib/date";
import type { Diary } from "@/types/diary";

interface DiaryDetailProps {
  date: Date | null;
  diary: Diary | undefined;
  onClose: () => void;
  onEditSave: (text: string) => void;
  onDelete: () => void;
  onComposeForDate?: (date: Date) => void;
}

export function DiaryDetail({
  date,
  diary,
  onClose,
  onEditSave,
  onDelete,
  onComposeForDate,
}: DiaryDetailProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const [confirmDel, setConfirmDel] = useState(false);

  useEffect(() => {
    setEditing(false);
    setDraft(diary?.text ?? "");
    setConfirmDel(false);
  }, [date, diary]);

  if (!date) return null;

  const isEmpty = !diary;

  return (
    <Dialog open onOpenChange={(open) => !open && !editing && onClose()}>
      <DialogContent
        showCloseButton={!editing}
        className="sm:max-w-lg"
      >
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base">
            <BookOpen className="size-4" />
            <span>{fmtKorFull(date)}</span>
            {editing && (
              <Badge variant="secondary" className="ml-1">
                편집 모드
              </Badge>
            )}
          </DialogTitle>
          <DialogDescription className="sr-only">
            {isEmpty ? "빈 일기" : editing ? "일기 편집" : "일기 보기"}
          </DialogDescription>
        </DialogHeader>

        {isEmpty && (
          <div className="flex flex-col items-center gap-4 py-6 text-center">
            <div
              aria-hidden
              className="flex size-16 items-center justify-center rounded-full bg-muted"
            >
              <BookOpen className="size-7 text-muted-foreground" />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-medium">이 날짜에는 아직 일기가 없어요.</p>
              <p className="text-xs text-muted-foreground">
                채팅으로 그날 일을 들려주시면 정리해드릴게요.
              </p>
            </div>
            {onComposeForDate && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  onComposeForDate(date);
                  onClose();
                }}
              >
                <MessageCircle data-icon="inline-start" />
                {fmtKor(date)} 채팅으로 들려주기
              </Button>
            )}
          </div>
        )}

        {!isEmpty && !editing && (
          <>
            <div className="whitespace-pre-line rounded-md bg-muted px-4 py-3 text-sm leading-relaxed">
              {diary.text}
            </div>
            <DialogFooter>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setConfirmDel(true)}
                className="text-destructive hover:text-destructive"
              >
                <Trash2 data-icon="inline-start" />
                삭제
              </Button>
              <Button
                size="sm"
                onClick={() => {
                  setDraft(diary.text);
                  setEditing(true);
                }}
              >
                <Pencil data-icon="inline-start" />
                편집
              </Button>
            </DialogFooter>
          </>
        )}

        {!isEmpty && editing && (
          <>
            <Textarea
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              rows={8}
              autoFocus
              aria-label="일기 본문 편집"
            />
            <DialogFooter>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setDraft(diary.text);
                  setEditing(false);
                }}
              >
                취소
              </Button>
              <Button
                size="sm"
                onClick={() => {
                  onEditSave(draft);
                  setEditing(false);
                }}
              >
                <Check data-icon="inline-start" />
                저장
              </Button>
            </DialogFooter>
            <DialogClose className="sr-only">close-disabled-during-edit</DialogClose>
          </>
        )}

        <AlertDialog open={confirmDel} onOpenChange={setConfirmDel}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>정말 삭제할까요?</AlertDialogTitle>
              <AlertDialogDescription>
                이 일기는 되돌릴 수 없어요.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>취소</AlertDialogCancel>
              <AlertDialogAction
                onClick={() => {
                  onDelete();
                  setConfirmDel(false);
                  onClose();
                }}
                className={buttonVariants({ variant: "destructive" })}
              >
                삭제
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </DialogContent>
    </Dialog>
  );
}
