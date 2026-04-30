const DOW_KOR = ["일", "월", "화", "수", "목", "금", "토"] as const;

export function fmtKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function fmtKor(d: Date): string {
  return `${d.getMonth() + 1}월 ${d.getDate()}일`;
}

export function fmtKorFull(d: Date): string {
  return `${d.getFullYear()}년 ${d.getMonth() + 1}월 ${d.getDate()}일 (${DOW_KOR[d.getDay()]})`;
}

export function addDays(d: Date, n: number): Date {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
}
