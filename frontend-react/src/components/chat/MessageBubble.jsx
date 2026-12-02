import { hourLabel } from "../../utils/formatTime";

export default function MessageBubble({ message, mine, showRead }) {
  return <div className={`flex ${mine ? "justify-end" : "justify-start"}`}><div className={`max-w-[85%] rounded-2xl px-4 py-2.5 sm:max-w-[70%] ${mine ? "bg-brand text-ink" : "border border-line bg-surface text-ink"}`}><p className="whitespace-pre-wrap break-words text-sm">{message.content}</p><div className={`mt-1 flex items-center gap-2 text-xs ${mine ? "justify-end text-ink-soft" : "text-ink-muted"}`}><span>{hourLabel(message.createdAt)}</span>{showRead && message.readAt && <span>Lu</span>}</div></div></div>;
}
