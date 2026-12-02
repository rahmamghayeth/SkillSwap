import { useState } from "react";
import { useNavigate } from "react-router-dom";
import Avatar from "../common/Avatar";
import Button from "../common/Button";
import Modal from "../common/Modal";
import UserProfileModal from "../users/UserProfileModal";
import ReviewModal from "../reviews/ReviewModal";
import { categoryByValue, exchangeStatusByValue, levelByValue, typeByValue } from "../../data/skillOptions";
import { completeExchange, respondToExchange } from "../../services/exchange.service";
import { card } from "../../styles";
import useAuth from "../../hooks/useAuth";
import useMessaging from "../../hooks/useMessaging";

function formatDate(value) {
  return value ? new Date(value).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" }) : "";
}

function mapActionError(error) {
  if (error.code === "INVALID_TRANSITION") return "Cette demande a déjà été traitée. Actualisez la liste.";
  if (error.code === "FORBIDDEN") return "Action non autorisée.";
  if (error.code === "NOT_FOUND") return "Demande introuvable.";
  if (error.code === "NETWORK_ERROR") return "Impossible de joindre le serveur.";
  return "Impossible de mettre à jour cette demande.";
}

function SkillSummary({ title, skill, showType = false }) {
  const category = categoryByValue[skill?.category] || categoryByValue.other;
  const level = levelByValue[skill?.level]?.label || "Niveau non précisé";
  return <section className="rounded-lg border border-line bg-canvas p-3"><p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">{title}</p><div className="mt-2 flex gap-3"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-base" style={{ backgroundColor: category.background, color: category.color }}><i className={category.icon} aria-hidden="true" /></span><div className="min-w-0"><div className="flex flex-wrap items-center gap-2">{showType && <span className={skill?.type === "wanted" ? "rounded-full border border-wanted-line bg-wanted-bg px-2 py-0.5 text-xs font-semibold text-ink" : "rounded-full bg-offered-bg px-2 py-0.5 text-xs font-semibold text-ink"}>{typeByValue[skill?.type]?.label || "Annonce"}</span>}<p className="font-semibold text-ink">{skill?.title || "Annonce"}</p></div><p className="text-sm text-ink-soft">{skill?.name || "Compétence non précisée"} · {level}</p></div></div></section>;
}

function ConfirmationModal({ title, message, confirmLabel, confirmVariant, loading, onClose, onConfirm }) {
  return <Modal title={title} onClose={onClose}><p className="text-ink-soft">{message}</p><div className="mt-6 flex flex-wrap justify-end gap-3"><Button type="button" variant="secondary" onClick={onClose}>Retour</Button><Button type="button" variant={confirmVariant} loading={loading} onClick={onConfirm}>{confirmLabel}</Button></div></Modal>;
}

export default function ExchangeCard({ exchange, onChange }) {
  const { user } = useAuth();
  const messaging = useMessaging();
  const navigate = useNavigate();
  const [profileUserId, setProfileUserId] = useState(null);
  const [confirmation, setConfirmation] = useState(null);
  const [acting, setActing] = useState(false);
  const [error, setError] = useState("");
  const [messageError, setMessageError] = useState("");
  const [reviewing, setReviewing] = useState(false);
  const otherUser = exchange.myRole === "requester" ? exchange.receiver : exchange.requester;
  const status = exchangeStatusByValue[exchange.status];

  async function update(statusValue) {
    setActing(true);
    setError("");
    try {
      const response = statusValue === "completed" ? await completeExchange(exchange.id) : await respondToExchange(exchange.id, statusValue);
      onChange(response.exchange);
      setConfirmation(null);
    } catch (requestError) {
      setError(mapActionError(requestError));
      setConfirmation(null);
    } finally {
      setActing(false);
    }
  }

  async function startConversation() {
    setMessageError("");
    try {
      const conversation = await messaging.startConversation(otherUser.id);
      navigate(`/app/messages/${conversation.id}`);
    } catch (requestError) {
      setMessageError(requestError.code === "NOT_FOUND" ? "Cet étudiant n'est pas disponible." : "Impossible de démarrer la conversation.");
    }
  }

  return <article className={`${card} p-5`}>
    <header className="flex flex-wrap items-start gap-3"><Avatar user={otherUser} size="md" /><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><button type="button" onClick={() => setProfileUserId(otherUser?.id)} className="max-w-full truncate text-left text-lg font-bold text-ink underline-offset-2 hover:underline focus:outline-none focus:ring-4 focus:ring-brand-soft">{otherUser?.firstName} {otherUser?.lastName}</button>{user?.role === "student" && <button type="button" onClick={startConversation} className="rounded-lg px-2 py-1 text-sm font-semibold text-ink hover:bg-brand-tint focus:outline-none focus:ring-4 focus:ring-brand-soft">Écrire</button>}</div><p className="text-sm text-ink-soft">{otherUser?.city || "Ville non renseignée"}</p><p className="mt-1 text-sm font-semibold text-ink">{exchange.myRole === "requester" ? "Demande envoyée" : "Demande reçue"}</p></div>{status && <span className={status.className}>{status.icon && <i className={status.icon} aria-hidden="true" />} {status.label}</span>}</header>
    <div className="mt-5 grid gap-3 md:grid-cols-2"><SkillSummary title="Compétence proposée" skill={exchange.offeredSkill} /><SkillSummary title="Annonce visée" skill={exchange.targetSkill} showType /></div>
    {exchange.message && <blockquote className="mt-5 border-l-4 border-brand-mid bg-brand-tint px-4 py-3 text-sm italic text-ink-soft">« {exchange.message} »</blockquote>}
    <div className="mt-5 flex flex-wrap gap-x-4 gap-y-1 text-sm text-ink-soft"><span>Envoyée le {formatDate(exchange.createdAt)}</span>{exchange.respondedAt && <span>Répondue le {formatDate(exchange.respondedAt)}</span>}{exchange.completedAt && <span>Terminée le {formatDate(exchange.completedAt)}</span>}</div>
    {error && <p role="alert" className="mt-4 text-sm font-medium text-danger">{error}</p>}
    {messageError && <p role="alert" className="mt-4 text-sm font-medium text-danger">{messageError}</p>}
    {exchange.status === "pending" && exchange.myRole === "receiver" && <div className="mt-5 flex flex-wrap gap-3"><Button type="button" loading={acting} onClick={() => update("accepted")}>Accepter</Button><Button type="button" variant="secondary" disabled={acting} onClick={() => setConfirmation("rejected")}>Refuser</Button></div>}
    {exchange.status === "pending" && exchange.myRole === "requester" && <div className="mt-5"><Button type="button" variant="secondary" disabled={acting} onClick={() => setConfirmation("cancelled")}>Annuler la demande</Button></div>}
    {exchange.status === "accepted" && <div className="mt-5"><Button type="button" disabled={acting} onClick={() => setConfirmation("completed")}>Marquer comme terminé</Button></div>}
    {exchange.status === "completed" && <div className="mt-5">{exchange.hasReviewed ? <p className="text-sm font-semibold text-ink-muted"><i className="fa-solid fa-check mr-2" aria-hidden="true" />Avis envoyé</p> : <Button type="button" onClick={() => setReviewing(true)}>Laisser un avis</Button>}</div>}
    {profileUserId && <UserProfileModal userId={profileUserId} onClose={() => setProfileUserId(null)} />}
    {reviewing && <ReviewModal exchange={exchange} onClose={() => setReviewing(false)} onCreated={() => onChange({ ...exchange, hasReviewed: true })} />}
    {confirmation === "rejected" && <ConfirmationModal title="Refuser la demande" message="Cette demande sera refusée." confirmLabel="Refuser" confirmVariant="danger" loading={acting} onClose={() => setConfirmation(null)} onConfirm={() => update("rejected")} />}
    {confirmation === "cancelled" && <ConfirmationModal title="Annuler la demande" message="Cette demande sera annulée." confirmLabel="Annuler la demande" confirmVariant="danger" loading={acting} onClose={() => setConfirmation(null)} onConfirm={() => update("cancelled")} />}
    {confirmation === "completed" && <ConfirmationModal title="Terminer l'échange" message="Confirmez-vous que cet échange est terminé ?" confirmLabel="Marquer comme terminé" loading={acting} onClose={() => setConfirmation(null)} onConfirm={() => update("completed")} />}
  </article>;
}
