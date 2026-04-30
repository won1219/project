import { Avatar } from "./Avatar";

interface InfoBubbleProps {
  text: string;
}

export function InfoBubble({ text }: InfoBubbleProps) {
  return (
    <div className="flex items-end gap-2.5">
      <Avatar />
      <div className="max-w-[74%] rounded-2xl rounded-bl-sm border border-dashed bg-card px-3.5 py-2.5 text-sm leading-relaxed text-muted-foreground">
        {text}
      </div>
    </div>
  );
}
