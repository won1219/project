import type { DiaryMap } from "@/types/diary";

function fmtKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function calculateStreak(diaries: DiaryMap, now: Date): number {
  let count = 0;
  const cursor = new Date(now);
  cursor.setHours(0, 0, 0, 0);

  while (diaries[fmtKey(cursor)]) {
    count++;
    cursor.setDate(cursor.getDate() - 1);
  }

  return count;
}
