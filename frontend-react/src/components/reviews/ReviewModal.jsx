import { useState } from "react";
import Button from "../common/Button";
import Modal from "../common/Modal";
import { createReview } from "../../services/review.service";
import StarRating from "./StarRating";
import { errorText, label } from "../../styles";

function validate(form) {
  if (!form.rating) return "Choisissez une note.";
  return "";
}

function mapError(error) {
  if (error.code === "INVALID_TRANSITION") return "L'échange n'est pas encore terminé.";
  if (error.code === "NOT_FOUND") return "Échange introuvable.";
  if (error.code === "NETWORK_ERROR") return "Impossible de joindre le serveur.";
  return "Impossible d'envoyer votre avis.";
}

export default function ReviewModal({ exchange, onClose, onCreated }) {
  const [form, setForm] = useState({ rating: 0, comment: "" });
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const otherUser = exchange.myRole === "requester" ? exchange.receiver : exchange.requester;

  async function handleSubmit(event) {
    event.preventDefault();
    const validationError = validate(form);
    if (validationError) return setError(validationError);
    setSubmitting(true); setError("");
    try {
      const response = await createReview({ exchangeId: exchange.id, rating: form.rating, comment: form.comment.trim() });
      onCreated(response.review);
      onClose();
    } catch (requestError) {
      if (requestError.code === "ALREADY_REVIEWED") { onCreated(); setNotice("Vous avez déjà donné votre avis."); } else setError(mapError(requestError));
    } finally { setSubmitting(false); }
  }

  return <Modal title="Laisser un avis" onClose={onClose}><form onSubmit={handleSubmit} className="space-y-5"><p className="text-ink-soft">Comment évaluez-vous votre échange avec <span className="font-semibold text-ink">{otherUser?.firstName} {otherUser?.lastName}</span> ?</p>{notice && <p role="status" className="rounded-lg border border-brand-mid bg-brand-tint px-3 py-2 text-sm text-ink">{notice}</p>}{error && <p role="alert" className={errorText}>{error}</p>}<div><p className={label}>Votre note</p><div className="mt-2"><StarRating value={form.rating} onChange={(rating) => setForm((current) => ({ ...current, rating }))} /></div></div><div><label htmlFor="review-comment" className={label}>Commentaire (facultatif)</label><textarea id="review-comment" value={form.comment} onChange={(event) => setForm((current) => ({ ...current, comment: event.target.value }))} maxLength="500" rows="4" className="mt-1 w-full rounded-lg border border-line bg-surface px-4 py-3 text-ink outline-none transition focus:border-brand-mid focus:ring-4 focus:ring-brand-soft" /><p className="text-right text-sm text-ink-muted">{form.comment.length}/500</p></div><div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end"><Button type="button" variant="secondary" onClick={onClose} disabled={submitting}>Annuler</Button><Button type="submit" loading={submitting}>Envoyer l'avis</Button></div></form></Modal>;
}
