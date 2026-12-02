import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Button from "../common/Button";
import Loader from "../common/Loader";
import Modal from "../common/Modal";
import { typeByValue } from "../../data/skillOptions";
import { createExchange } from "../../services/exchange.service";
import { listSkills } from "../../services/skill.service";
import { errorText, inputBase, inputError, label } from "../../styles";

function normalizeSkillName(value = "") {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
}

function matchingOfferedSkill(targetSkill, offeredSkills) {
  if (targetSkill?.type !== "wanted") return offeredSkills[0]?.id || "";
  const sameName = offeredSkills.find((skill) => normalizeSkillName(skill.name) === normalizeSkillName(targetSkill.name));
  return (sameName || offeredSkills.find((skill) => skill.category === targetSkill.category) || offeredSkills[0])?.id || "";
}

function validate(values) {
  const errors = {};
  if (!values.targetSkillId) errors.targetSkillId = "Choisissez une annonce à viser.";
  if (!values.offeredSkillId) errors.offeredSkillId = "Choisissez une compétence à proposer.";
  if (values.message.length > 500) errors.message = "Le message ne peut pas dépasser 500 caractères.";
  return errors;
}

function mapSubmitError(error) {
  if (error.code === "SKILL_MISMATCH") return "Votre compétence ne correspond pas à l'annonce visée (même nom ou même catégorie requis).";
  if (error.code === "DUPLICATE_EXCHANGE") return "Vous avez déjà une demande en cours pour ces deux annonces.";
  if (error.code === "NOT_FOUND") return "Cette annonce n'est plus disponible.";
  if (error.code === "FORBIDDEN") return "Seuls les étudiants peuvent proposer un échange.";
  if (error.code === "NETWORK_ERROR") return "Impossible de joindre le serveur.";
  return "Impossible d'envoyer la demande pour le moment.";
}

function typeBadgeClass(type) {
  return type === "wanted" ? "border border-wanted-line bg-wanted-bg text-ink" : "bg-offered-bg text-ink";
}

export default function ProposeExchangeModal({ targetUserId, targetUserName, initialTargetId, initialOfferedId, onClose, onCreated }) {
  const [targetSkills, setTargetSkills] = useState([]);
  const [offeredSkills, setOfferedSkills] = useState([]);
  const [values, setValues] = useState({ targetSkillId: "", offeredSkillId: "", message: "" });
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    async function loadSkills() {
      setLoading(true);
      setLoadError("");
      try {
        const [targetResponse, offeredResponse] = await Promise.all([
          listSkills({ userId: targetUserId, limit: 50 }, { signal: controller.signal }),
          listSkills({ mine: true, type: "offered", limit: 50 }, { signal: controller.signal })
        ]);
        if (controller.signal.aborted) return;
        const nextTargets = targetResponse.skills || [];
        const nextOffered = offeredResponse.skills || [];
        const selectedTarget = nextTargets.find((skill) => skill.id === initialTargetId) || nextTargets[0];
        const selectedOffered = nextOffered.find((skill) => skill.id === initialOfferedId) || nextOffered.find((skill) => skill.id === matchingOfferedSkill(selectedTarget, nextOffered));
        setTargetSkills(nextTargets);
        setOfferedSkills(nextOffered);
        setValues((current) => ({ ...current, targetSkillId: selectedTarget?.id || "", offeredSkillId: selectedOffered?.id || "" }));
      } catch (error) {
        if (!controller.signal.aborted) setLoadError(error.code === "NETWORK_ERROR" ? "Impossible de joindre le serveur." : "Impossible de charger les annonces.");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    loadSkills();
    return () => controller.abort();
  }, [initialOfferedId, initialTargetId, targetUserId]);

  function selectTarget(targetSkillId) {
    const target = targetSkills.find((skill) => skill.id === targetSkillId);
    setValues((current) => ({ ...current, targetSkillId, offeredSkillId: matchingOfferedSkill(target, offeredSkills) }));
    setErrors((current) => ({ ...current, targetSkillId: "", offeredSkillId: "" }));
  }

  function updateValue(event) {
    const { name, value } = event.target;
    setValues((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: "" }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const nextErrors = validate(values);
    setErrors(nextErrors);
    setSubmitError("");
    if (Object.keys(nextErrors).length) return;
    setSubmitting(true);
    try {
      const response = await createExchange({ ...values, message: values.message.trim() || undefined });
      onCreated(response.exchange);
      onClose();
    } catch (error) {
      if (error.code === "VALIDATION_ERROR") {
        setErrors((current) => ({ ...current, ...(error.errors || {}) }));
        setSubmitError("Vérifiez les informations saisies.");
      } else {
        setSubmitError(mapSubmitError(error));
      }
    } finally {
      setSubmitting(false);
    }
  }

  const selectedTarget = targetSkills.find((skill) => skill.id === values.targetSkillId);

  return (
    <Modal title={`Proposer un échange${targetUserName ? ` à ${targetUserName}` : ""}`} onClose={onClose}>
      <div className="max-h-[70vh] overflow-y-auto pr-1">
        {loading && <Loader label="Chargement des annonces…" />}
        {!loading && loadError && <p role="alert" className="text-danger">{loadError}</p>}
        {!loading && !loadError && offeredSkills.length === 0 && <div className="space-y-4"><p className="text-ink-soft">Publiez d'abord une annonce « Je propose » pour pouvoir proposer un échange.</p><Link to="/app/skills/new" className="inline-flex items-center justify-center rounded-lg bg-brand px-5 py-3 font-semibold text-ink transition hover:bg-brand-hover focus:outline-none focus:ring-4 focus:ring-brand-soft" onClick={onClose}>Publier une annonce</Link></div>}
        {!loading && !loadError && offeredSkills.length > 0 && targetSkills.length === 0 && <p className="text-ink-soft">Cet étudiant n'a aucune annonce active.</p>}
        {!loading && !loadError && offeredSkills.length > 0 && targetSkills.length > 0 && <form className="space-y-6" onSubmit={handleSubmit} noValidate>
          {submitError && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm font-medium text-red-700">{submitError}</p>}
          <fieldset aria-describedby={errors.targetSkillId ? "target-skill-error" : undefined}>
            <legend className={label}>Annonce visée</legend>
            <div className="mt-3 space-y-2">
              {targetSkills.map((skill) => <label key={skill.id} className="flex cursor-pointer items-start gap-3 rounded-lg border border-line p-3 text-sm text-ink has-[:checked]:border-brand-mid has-[:checked]:bg-brand-tint"><input type="radio" name="targetSkillId" value={skill.id} checked={values.targetSkillId === skill.id} onChange={() => selectTarget(skill.id)} className="mt-1 h-4 w-4 accent-brand" /><span className="min-w-0 flex-1"><span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-semibold ${typeBadgeClass(skill.type)}`}>{typeByValue[skill.type]?.label || "Annonce"}</span><span className="mt-1 block font-semibold">{skill.title}</span><span className="block text-ink-soft">{skill.name}</span></span></label>)}
            </div>
            {errors.targetSkillId && <p id="target-skill-error" className={`mt-2 ${errorText}`}>{errors.targetSkillId}</p>}
          </fieldset>
          <fieldset aria-describedby={errors.offeredSkillId ? "offered-skill-error" : undefined}>
            <legend className={label}>Compétence proposée</legend>
            <div className="mt-3 space-y-2">
              {offeredSkills.map((skill) => {
                const isMatch = selectedTarget?.type === "wanted" && (normalizeSkillName(skill.name) === normalizeSkillName(selectedTarget.name) || skill.category === selectedTarget.category);
                return <label key={skill.id} className="flex cursor-pointer items-start gap-3 rounded-lg border border-line p-3 text-sm text-ink has-[:checked]:border-brand-mid has-[:checked]:bg-brand-tint"><input type="radio" name="offeredSkillId" value={skill.id} checked={values.offeredSkillId === skill.id} onChange={updateValue} className="mt-1 h-4 w-4 accent-brand" /><span className="min-w-0 flex-1"><span className="font-semibold">{skill.title}</span><span className="block text-ink-soft">{skill.name}</span>{isMatch && <span className="mt-1 inline-flex rounded-full bg-offered-bg px-2 py-0.5 text-xs font-semibold text-ink">Correspond</span>}</span></label>;
              })}
            </div>
            {errors.offeredSkillId && <p id="offered-skill-error" className={`mt-2 ${errorText}`}>{errors.offeredSkillId}</p>}
          </fieldset>
          <div>
            <label htmlFor="exchange-message" className={label}>Message <span className="font-normal text-ink-soft">(facultatif)</span></label>
            <textarea id="exchange-message" name="message" value={values.message} onChange={updateValue} maxLength="500" rows="4" aria-describedby={errors.message ? "message-error" : "message-count"} className={`${inputBase} ${errors.message ? inputError : ""} mt-2 resize-y`} />
            <div className="mt-2 flex justify-between gap-3 text-sm text-ink-soft"><span id="message-count">{values.message.length}/500</span>{errors.message && <span id="message-error" className={errorText}>{errors.message}</span>}</div>
          </div>
          <div className="flex flex-wrap justify-end gap-3"><Button type="button" variant="secondary" onClick={onClose}>Annuler</Button><Button type="submit" loading={submitting} disabled={!values.targetSkillId || !values.offeredSkillId}>Envoyer la demande</Button></div>
        </form>}
      </div>
    </Modal>
  );
}
