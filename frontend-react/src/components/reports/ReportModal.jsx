import { useState } from "react";
import Button from "../common/Button";
import Modal from "../common/Modal";
import { reportReasons } from "../../data/skillOptions";
import { createReport } from "../../services/report.service";
import { errorText, inputBase, label } from "../../styles";

function mapError(error) {
  if (error.code === "DUPLICATE_REPORT") return "Vous avez déjà signalé cet utilisateur.";
  if (error.code === "NOT_FOUND") return "Utilisateur introuvable.";
  if (error.code === "FORBIDDEN") return "Action non autorisée.";
  if (error.code === "NETWORK_ERROR") return "Impossible de joindre le serveur.";
  return "Impossible d'envoyer le signalement.";
}

export default function ReportModal({ user, onClose }) {
  const [form, setForm] = useState({ reason: "", description: "" });
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [submitting, setSubmitting] = useState(false);
  async function handleSubmit(event) { event.preventDefault(); if (!form.reason) return setError("Choisissez un motif."); setSubmitting(true); setError(""); try { await createReport({ reportedUserId: user.id, reason: form.reason, description: form.description.trim() }); setSuccess("Signalement envoyé. Merci."); } catch (requestError) { setError(mapError(requestError)); } finally { setSubmitting(false); } }
  return <Modal title="Signaler un utilisateur" onClose={onClose}><form onSubmit={handleSubmit} className="space-y-5"><p className="text-ink-soft">Signaler <span className="font-semibold text-ink">{user.firstName} {user.lastName}</span>.</p>{success && <p role="status" className="rounded-lg border border-brand-mid bg-brand-tint px-3 py-2 text-sm text-ink">{success}</p>}{error && <p role="alert" className={errorText}>{error}</p>}<div><label htmlFor="report-reason" className={label}>Motif</label><select id="report-reason" value={form.reason} onChange={(event) => setForm((current) => ({ ...current, reason: event.target.value }))} className={`${inputBase} mt-1`} required><option value="">Choisissez un motif</option>{reportReasons.map((reason) => <option key={reason.value} value={reason.value}>{reason.label}</option>)}</select></div><div><label htmlFor="report-description" className={label}>Précisions (facultatif)</label><textarea id="report-description" value={form.description} onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))} maxLength="1000" rows="4" className={`${inputBase} mt-1`} /><p className="text-right text-sm text-ink-muted">{form.description.length}/1000</p></div><div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end"><Button type="button" variant="secondary" onClick={onClose} disabled={submitting}>Fermer</Button><Button type="submit" loading={submitting}>Envoyer le signalement</Button></div></form></Modal>;
}
