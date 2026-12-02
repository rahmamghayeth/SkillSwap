import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import Avatar from "../common/Avatar";
import Loader from "../common/Loader";
import useAuth from "../../hooks/useAuth";
import useChat from "../../hooks/useChat";
import useSocket from "../../hooks/useSocket";
import { dayLabel } from "../../utils/formatTime";
import MessageBubble from "./MessageBubble";
import MessageComposer from "./MessageComposer";

function isSameDay(first, second) {
  return new Date(first).toDateString() === new Date(second).toDateString();
}

export default function ChatWindow({ conversation, compact = false }) {
  const { user } = useAuth();
  const { connected } = useSocket();
  const { messages, hasMore, loading, loadingOlder, sending, error, send, loadOlder } = useChat(conversation?.id);
  const scrollRef = useRef(null);
  const priorIdsRef = useRef([]);

  useEffect(() => {
    const container = scrollRef.current;
    if (!container || !messages.length) return;
    const previousIds = priorIdsRef.current;
    const latest = messages[messages.length - 1];
    const newMessage = !previousIds.includes(latest.id);
    const nearBottom = container.scrollHeight - container.scrollTop - container.clientHeight <= 120;
    if (!previousIds.length || (newMessage && (String(latest.senderId) === String(user?.id) || nearBottom))) container.scrollTop = container.scrollHeight;
    priorIdsRef.current = messages.map((message) => message.id);
  }, [messages, user?.id]);

  useEffect(() => {
    priorIdsRef.current = [];
  }, [conversation?.id]);

  if (!conversation) return <div className="hidden flex-1 items-center justify-center bg-canvas p-8 text-center text-ink-soft lg:flex">Sélectionnez une conversation pour lire vos messages.</div>;

  let lastOwnIndex = -1;
  messages.forEach((message, index) => { if (String(message.senderId) === String(user?.id)) lastOwnIndex = index; });
  return <section className={`flex min-h-0 flex-1 flex-col bg-canvas ${compact ? "min-h-[calc(100vh-11rem)]" : ""}`}><header className="flex items-center gap-3 border-b border-line bg-surface px-4 py-3"><Link to="/app/messages" className="rounded-lg p-2 text-ink hover:bg-canvas focus:outline-none focus:ring-4 focus:ring-brand-soft lg:hidden" aria-label="Retour aux conversations"><i className="fa-solid fa-arrow-left" aria-hidden="true" /></Link><Avatar user={conversation.otherUser} size="sm" /><div className="min-w-0"><h2 className="truncate font-bold text-ink">{conversation.otherUser.firstName} {conversation.otherUser.lastName}</h2><p className="truncate text-sm text-ink-soft">{conversation.otherUser.city || "Ville non renseignée"}</p>{!connected && <p className="text-xs text-ink-muted">Hors ligne : actualisation automatique</p>}</div></header><div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto p-4"><div className="mx-auto max-w-3xl space-y-3">{hasMore && <div className="text-center"><button type="button" onClick={loadOlder} disabled={loadingOlder} className="rounded-lg px-3 py-2 text-sm font-semibold text-ink hover:bg-brand-tint focus:outline-none focus:ring-4 focus:ring-brand-soft">{loadingOlder ? "Chargement…" : "Charger les messages précédents"}</button></div>}{loading && <Loader label="Chargement des messages…" />}{!loading && !messages.length && <p className="py-10 text-center text-ink-soft">Aucun message. Dites bonjour !</p>}{messages.map((message, index) => <div key={message.id} className="space-y-2">{(index === 0 || !isSameDay(message.createdAt, messages[index - 1].createdAt)) && <div className="flex items-center gap-3 py-2"><span className="h-px flex-1 bg-line" /><span className="text-xs font-semibold text-ink-muted">{dayLabel(message.createdAt)}</span><span className="h-px flex-1 bg-line" /></div>}<MessageBubble message={message} mine={String(message.senderId) === String(user?.id)} showRead={index === lastOwnIndex} /></div>)}</div></div>{error && <p role="alert" className="border-t border-line bg-surface px-4 py-2 text-sm text-danger">{error}</p>}<MessageComposer sending={sending} onSend={send} /></section>;
}
