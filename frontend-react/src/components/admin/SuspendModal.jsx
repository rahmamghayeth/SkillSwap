import { useState } from "react";
import Button from "../common/Button";
import Modal from "../common/Modal";
import { errorText, label } from "../../styles";

export default function SuspendModal({ user, onClose, onConfirm, submitting, error }) {
  const [form, setForm] = useState({ reason: "" });

  function handleChange(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    await onConfirm(form.reason.trim());
  }

  return (
    <Modal title="Suspendre le compte" onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-5">
        <p className="text-ink-soft">Vous allez suspendre le compte de <span className="font-semibold text-ink">{user.firstName} {user.lastName}</span>. Cette action bloque son accès à la plateforme.</p>
        {error && <p role="alert" className={errorText}>{error}</p>}
        <div className="space-y-1.5">
          <label htmlFor="suspension-reason" className={label}>Motif (facultatif)</label>
          <textarea id="suspension-reason" name="reason" value={form.reason} onChange={handleChange} maxLength="300" rows="4" className="w-full rounded-lg border border-line bg-surface px-4 py-3 text-ink outline-none transition focus:border-brand-mid focus:ring-4 focus:ring-brand-soft" />
          <p className="text-right text-sm text-ink-muted">{form.reason.length}/300</p>
        </div>
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button type="button" variant="secondary" onClick={onClose} disabled={submitting}>Annuler</Button>
          <Button type="submit" variant="danger" loading={submitting}>Suspendre</Button>
        </div>
      </form>
    </Modal>
  );
}
