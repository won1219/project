"use client";

import { Card } from "@/components/ui/card";

interface SidebarStatsProps {
  totalDays: number;
  streakDays: number;
}

export function SidebarStats({ totalDays, streakDays }: SidebarStatsProps) {
  return (
    <div className="grid grid-cols-2 gap-2">
      <StatCard label="기록한 날" value={totalDays} />
      <StatCard label="연속 기록" value={streakDays} accent />
    </div>
  );
}

function StatCard({ label, value, accent = false }: { label: string; value: number; accent?: boolean }) {
  return (
    <Card className={"px-4 py-3 gap-1 " + (accent ? "bg-accent" : "")}>
      <div className="flex items-baseline gap-1">
        <span className="text-2xl font-bold leading-none tracking-tight">{value}</span>
        <span className="text-xs font-medium text-muted-foreground">일</span>
      </div>
      <span className="text-xs text-muted-foreground">{label}</span>
    </Card>
  );
}
