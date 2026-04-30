import type { DiaryMap } from "@/types/diary";
import { fmtKey } from "@/lib/date";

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
