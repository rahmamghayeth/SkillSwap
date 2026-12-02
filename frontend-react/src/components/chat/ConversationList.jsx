import { Link } from "react-router-dom";
import Avatar from "../common/Avatar";
import useAuth from "../../hooks/useAuth";
import { relativeTime } from "../../utils/formatTime";

export default function ConversationList({ conversations, selectedId, onSelect }) {
  const { user } = useAuth();
  return <nav className="divide-y divide-line" aria-label="Conversations">
    {conversations.map((conversation) => {
      const isMine = String(conversation.lastMessage?.senderId) === String(user?.id);
      const selected = conversation.id === selectedId;
      return <Link key={conversation.id} to={`/app/messages/${conversation.id}`} onClick={() => onSelect?.(conversation)} className={`flex w-full items-center gap-3 px-4 py-3 text-left transition focus:outline-none focus:ring-4 focus:ring-inset focus:ring-brand-soft ${selected ? "bg-brand-tint" : "hover:bg-canvas"}`} aria-current={selected ? "page" : undefined}>
        <Avatar user={conversation.otherUser} size="sm" />
        <span className="min-w-0 flex-1"><span className="flex items-center justify-between gap-2"><span className="truncate font-semibold text-ink">{conversation.otherUser.firstName} {conversation.otherUser.lastName}</span><span className="shrink-0 text-xs text-ink-muted">{relativeTime(conversation.lastMessage?.createdAt || conversation.updatedAt)}</span></span><span className="mt-1 flex items-center gap-2"><span className="truncate text-sm text-ink-soft">{conversation.lastMessage ? `${isMine ? "Vous : " : ""}${conversation.lastMessage.content}` : "Aucun message"}</span>{conversation.unreadCount > 0 && <span className="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-brand px-1 text-xs font-bold text-ink" aria-label={`${conversation.unreadCount} messages non lus`}>{conversation.unreadCount}</span>}</span></span>
      </Link>;
    })}
  </nav>;
}
