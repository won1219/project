interface UserBubbleProps {
  text: string;
}

export function UserBubble({ text }: UserBubbleProps) {
  return (
    <div className="flex items-end justify-end">
      <div className="max-w-[74%] whitespace-pre-line rounded-2xl rounded-br-sm bg-foreground px-3.5 py-2.5 text-sm leading-relaxed text-background">
        {text}
      </div>
    </div>
  );
}
