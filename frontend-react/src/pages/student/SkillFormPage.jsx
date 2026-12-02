import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import SkillForm from "../../components/forms/SkillForm";
import Loader from "../../components/common/Loader";
import useAuth from "../../hooks/useAuth";
import { createSkill, getSkill, updateSkill } from "../../services/skill.service";
import { card } from "../../styles";

function skillFieldMessage(field) {
  const messages = { name: "La compétence est invalide.", title: "Le titre est invalide.", description: "La description est invalide.", category: "La catégorie est invalide.", level: "Le niveau est invalide.", exchangeInReturn: "La proposition d'échange est invalide.", "availability.days": "Les jours disponibles sont invalides.", "availability.timeSlot": "Le créneau préféré est invalide." };
  return messages[field] || "Cette information est invalide.";
}

function mapFieldErrors(error) {
  if (error.code === "DUPLICATE_SKILL") return { name: "Vous avez déjà une annonce avec cette compétence et ce type." };
  if (error.code !== "VALIDATION_ERROR") return {};
  return (error.errors || []).reduce((result, item) => ({ ...result, [item.field]: skillFieldMessage(item.field) }), {});
}

function mapFormError(error) {
  if (error.code === "NETWORK_ERROR") return "Impossible de joindre le serveur. Vérifiez votre connexion et réessayez.";
  if (error.code === "VALIDATION_ERROR") return "Veuillez vérifier les informations saisies.";
  if (error.code === "DUPLICATE_SKILL") return "Veuillez corriger le champ indiqué.";
  return "Une erreur est survenue. Veuillez réessayer.";
}

export default function SkillFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const isEdit = Boolean(id);
  const [skill, setSkill] = useState(null);
  const [loading, setLoading] = useState(isEdit);
  const [loadError, setLoadError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});

  useEffect(() => {
    if (!isEdit) return undefined;
    const controller = new AbortController();
    async function loadSkill() {
      setLoading(true);
      setLoadError("");
      try {
        const response = await getSkill(id, { signal: controller.signal });
        if (!controller.signal.aborted) {
          if (response.skill.userId !== user?.id) setLoadError("not-found");
          else setSkill(response.skill);
        }
      } catch (error) {
        if (error.name !== "AbortError" && !controller.signal.aborted) setLoadError(error.code === "NOT_FOUND" ? "not-found" : "generic");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    loadSkill();
    return () => controller.abort();
  }, [id, isEdit, user?.id]);

  async function handleSubmit(payload) {
    setSubmitting(true);
    setServerError("");
    setFieldErrors({});
    try {
      if (isEdit) await updateSkill(id, payload);
      else await createSkill(payload);
      navigate("/app/skills");
    } catch (error) {
      setFieldErrors(mapFieldErrors(error));
      setServerError(mapFormError(error));
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) return <Loader label="Chargement de l'annonce…" />;
  if (loadError === "not-found") return <section className="mx-auto max-w-3xl rounded-xl border border-line bg-surface p-8 text-center"><i className="fa-regular fa-folder-open text-3xl text-ink-muted" aria-hidden="true" /><h1 className="mt-4 text-2xl font-bold text-ink">Annonce introuvable</h1><p className="mt-2 text-ink-soft">Cette annonce n'existe pas ou ne vous appartient pas.</p></section>;
  if (loadError) return <section className="mx-auto max-w-3xl rounded-xl border border-red-200 bg-red-50 p-8 text-center text-red-700"><h1 className="text-2xl font-bold">Impossible de charger l'annonce</h1><p className="mt-2">Veuillez réessayer plus tard.</p></section>;

  return (
    <section className="mx-auto max-w-3xl space-y-6">
      <div><p className="text-sm font-semibold uppercase tracking-wider text-ink-muted">Mes annonces</p><h1 className="mt-2 text-3xl font-bold text-ink">{isEdit ? "Modifier l'annonce" : "Publier une annonce"}</h1><p className="mt-2 text-ink-soft">{isEdit ? "Mettez à jour les détails de votre annonce." : "Présentez une compétence à proposer ou à rechercher."}</p></div>
      <div className={card + " p-5 sm:p-7"}><SkillForm initialValues={skill} isEdit={isEdit} onSubmit={handleSubmit} submitting={submitting} serverError={serverError} fieldErrors={fieldErrors} /></div>
    </section>
  );
}
