import { Navigate, useParams } from "react-router-dom";
import ChatWindow from "../../components/chat/ChatWindow";
import ConversationList from "../../components/chat/ConversationList";
import EmptyState from "../../components/common/EmptyState";
import Loader from "../../components/common/Loader";
import useAuth from "../../hooks/useAuth";
import useMessaging from "../../hooks/useMessaging";
import { card } from "../../styles";

export default function MessagesPage() {
  const { user } = useAuth();
  const { conversationId } = useParams();
  const messaging = useMessaging();
  if (user?.role === "admin") return <Navigate to="/admin" replace />;
  if (!messaging) return null;
  const selected = messaging.conversations.find((conversation) => conversation.id === conversationId);
  return <section className="space-y-5"><div><p className="text-sm font-semibold uppercase tracking-wider text-ink-muted">Mon espace</p><h1 className="mt-2 text-3xl font-bold text-ink">Messages</h1></div>{messaging.error && <p role="alert" className="text-sm text-danger">{messaging.error}</p>}<div className={`${card} min-h-[calc(100vh-14rem)] overflow-hidden lg:grid lg:grid-cols-[20rem_minmax(0,1fr)]`}>{conversationId ? <div className="hidden border-r border-line lg:block">{messaging.loading && !messaging.conversations.length ? <Loader label="Chargement des conversations…" /> : messaging.conversations.length ? <ConversationList conversations={messaging.conversations} selectedId={conversationId} /> : <EmptyState title="Aucune conversation" message="Aucune conversation pour le moment. Démarrez-en une depuis un profil ou un échange." />}</div> : null}{!conversationId && <div className="lg:border-r lg:border-line">{messaging.loading && !messaging.conversations.length ? <Loader label="Chargement des conversations…" /> : messaging.conversations.length ? <ConversationList conversations={messaging.conversations} /> : <EmptyState title="Aucune conversation" message="Aucune conversation pour le moment. Démarrez-en une depuis un profil ou un échange." />}</div>}<ChatWindow key={selected?.id || "empty"} conversation={selected} compact={Boolean(conversationId)} /></div></section>;
}
