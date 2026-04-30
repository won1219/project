import { Avatar } from "./Avatar";

interface WelcomeBubbleProps {
  text: string;
  hint?: string;
}

export function WelcomeBubble({ text, hint }: WelcomeBubbleProps) {
  return (
    <div className="flex items-end gap-2.5">
      <Avatar />
      <div className="max-w-[74%] rounded-2xl rounded-bl-sm border bg-muted px-3.5 py-2.5 text-sm leading-relaxed">
        <div>{text}</div>
        {hint && <div className="mt-1 text-xs text-muted-foreground">{hint}</div>}
      </div>
    </div>
  );
}
