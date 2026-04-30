import { Sparkles } from "lucide-react";

export function Avatar() {
  return (
    <div
      className="flex size-7 shrink-0 items-center justify-center rounded-full border bg-accent"
      aria-hidden
    >
      <Sparkles className="size-3.5" />
    </div>
  );
}
