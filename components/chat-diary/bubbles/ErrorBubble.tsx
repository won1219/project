import { AlertCircle, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar } from "./Avatar";

interface ErrorBubbleProps {
  text: string;
  onRetry?: () => void;
}

export function ErrorBubble({ text, onRetry }: ErrorBubbleProps) {
  return (
    <div className="flex items-end gap-2.5">
      <Avatar />
      <div className="flex max-w-[74%] flex-col gap-2">
        <div className="rounded-2xl rounded-bl-sm border border-destructive/50 bg-destructive/10 px-3.5 py-2.5 text-sm leading-relaxed">
          <div className="flex items-center gap-1.5 text-destructive">
            <AlertCircle className="size-4" />
            {text}
          </div>
          <div className="mt-1 text-xs text-muted-foreground">잠시 후 다시 시도해주세요.</div>
        </div>
        {onRetry && (
          <Button size="sm" variant="outline" onClick={onRetry} className="self-start">
            <RotateCcw data-icon="inline-start" />
            재시도
          </Button>
        )}
      </div>
    </div>
  );
}
