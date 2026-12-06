import { useState } from "react";
import ProfileForm from "../../components/forms/ProfileForm";
import useAuth from "../../hooks/useAuth";
import { updateMe } from "../../services/user.service";
import { card } from "../../styles";

function profileFieldMessage(field) {
  const messages = { firstName: "Le prénom est invalide.", lastName: "Le nom est invalide.", university: "L'université est invalide.", city: "La ville est invalide.", bio: "La biographie est invalide.", profilePicture: "La photo de profil est invalide." };
  return messages[field] || "Cette information est invalide.";
}

function mapFieldErrors(error) {
  if (error.code !== "VALIDATION_ERROR") return {};
  return (error.errors || []).reduce((result, item) => ({ ...result, [item.field]: profileFieldMessage(item.field) }), {});
}

function mapProfileError(error) {
  if (error.code === "NETWORK_ERROR") return "Impossible de joindre le serveur. Vérifiez votre connexion et réessayez.";
  if (error.code === "VALIDATION_ERROR") return "Veuillez vérifier les informations saisies.";
  return "Une erreur est survenue. Veuillez réessayer.";
}

export default function ProfilePage() {
  const { user, updateUser } = useAuth();
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [notice, setNotice] = useState("");

  async function handleSubmit(payload) {
    setSubmitting(true);
    setServerError("");
    setFieldErrors({});
    setNotice("");
    try {
      const response = await updateMe(payload);
      updateUser(response.user);
      setNotice("Profil mis à jour.");
    } catch (error) {
      setFieldErrors(mapFieldErrors(error));
      setServerError(mapProfileError(error));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="mx-auto max-w-3xl space-y-6">
      <div><p className="text-sm font-semibold uppercase tracking-wider text-ink-muted">Mon espace</p><h1 className="mt-2 text-3xl font-bold text-ink">Mon profil</h1><p className="mt-2 text-ink-soft">Gardez vos informations à jour pour faciliter les échanges.</p></div>
      {notice && <p role="status" className="rounded-lg border border-brand-mid bg-brand-tint px-4 py-3 text-sm text-ink">{notice}</p>}
      <div className={card + " p-5 sm:p-7"}><ProfileForm user={user} onSubmit={handleSubmit} submitting={submitting} serverError={serverError} fieldErrors={fieldErrors} /></div>
    </section>
  );
}
