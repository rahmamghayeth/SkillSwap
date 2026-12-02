import { useState } from "react";
import { availabilityDays, skillCategories, skillLevels, skillTypes, timeSlots } from "../../data/skillOptions";
import { errorText, inputBase, inputError, label } from "../../styles";
import Button from "../common/Button";
import Input from "../common/Input";

const steps = ["Type", "Compétence", "Détails"];

function createInitialValues(values) {
  return { type: values?.type || "offered", category: values?.category || "", name: values?.name || "", level: values?.level || "beginner", title: values?.title || "", description: values?.description || "", exchangeInReturn: values?.exchangeInReturn || "", availability: { days: values?.availability?.days || [], timeSlot: values?.availability?.timeSlot || "flexible" } };
}

function validateStep(step, data) {
  const errors = {};
  if (step === 1 && !["offered", "wanted"].includes(data.type)) errors.type = "Choisissez le type de votre annonce.";
  if (step === 2) {
    if (!data.category) errors.category = "Choisissez une catégorie.";
    if (!data.name.trim() || data.name.trim().length > 100) errors.name = "La compétence doit contenir entre 1 et 100 caractères.";
    if (!data.level) errors.level = "Choisissez un niveau.";
  }
  if (step === 3) {
    if (!data.title.trim() || data.title.trim().length > 120) errors.title = "Le titre doit contenir entre 1 et 120 caractères.";
    if (data.description.length > 1000) errors.description = "La description ne peut pas dépasser 1 000 caractères.";
    if (data.exchangeInReturn.length > 300) errors.exchangeInReturn = "La proposition d'échange ne peut pas dépasser 300 caractères.";
  }
  return errors;
}

export default function SkillForm({ initialValues, isEdit, onSubmit, submitting, serverError, fieldErrors = {} }) {
  const [form, setForm] = useState(() => createInitialValues(initialValues));
  const [step, setStep] = useState(1);
  const [errors, setErrors] = useState({});

  function fieldError(name) {
    return errors[name] || fieldErrors[name];
  }

  function update(name, value) {
    setForm((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: undefined }));
  }

  function updateAvailability(name, value) {
    setForm((current) => ({ ...current, availability: { ...current.availability, [name]: value } }));
    setErrors((current) => ({ ...current, [`availability.${name}`]: undefined }));
  }

  function toggleDay(day) {
    const nextDays = form.availability.days.includes(day) ? form.availability.days.filter((current) => current !== day) : [...form.availability.days, day];
    updateAvailability("days", nextDays);
  }

  function nextStep() {
    const validationErrors = validateStep(step, form);
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length === 0) setStep((current) => Math.min(3, current + 1));
  }

  function previousStep() {
    setErrors({});
    setStep((current) => Math.max(1, current - 1));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (step !== 3) return;
    const validationErrors = { ...validateStep(1, form), ...validateStep(2, form), ...validateStep(3, form) };
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) return;
    const payload = { category: form.category, name: form.name.trim(), level: form.level, title: form.title.trim(), description: form.description.trim(), exchangeInReturn: form.exchangeInReturn.trim(), availability: form.availability };
    await onSubmit(isEdit ? payload : { type: form.type, ...payload });
  }

  return (
    <form className="space-y-6" onSubmit={handleSubmit} noValidate>
      <ol className="grid grid-cols-3 gap-2" aria-label="Étapes de publication">{steps.map((item, index) => { const number = index + 1; const active = number === step; const complete = number < step; return <li key={item} className="flex flex-col items-center gap-2 text-center text-xs font-semibold sm:flex-row sm:text-left"><span className={active || complete ? "flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand text-ink" : "flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-line bg-surface text-ink-muted"}>{number}</span><span className={active ? "text-ink" : "text-ink-muted"}>{item}</span></li>; })}</ol>
      {serverError && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{serverError}</p>}
      {step === 1 && <fieldset><legend className="text-xl font-bold text-ink">Que souhaitez-vous publier ?</legend><p className="mt-1 text-sm text-ink-soft">Choisissez le sens de votre annonce.</p><div className="mt-5 grid gap-4 sm:grid-cols-2">{skillTypes.map((type) => <button key={type.value} type="button" disabled={isEdit} className={form.type === type.value ? "rounded-xl border-2 border-brand-mid bg-brand-tint p-5 text-left text-ink focus:outline-none focus:ring-4 focus:ring-brand-soft disabled:cursor-not-allowed disabled:opacity-80" : "rounded-xl border-2 border-line bg-surface p-5 text-left text-ink hover:border-brand-mid focus:outline-none focus:ring-4 focus:ring-brand-soft disabled:cursor-not-allowed disabled:opacity-80"} aria-pressed={form.type === type.value} onClick={() => update("type", type.value)}><i className={type.value === "offered" ? "fa-solid fa-handshake mb-3 text-xl" : "fa-solid fa-magnifying-glass mb-3 text-xl"} aria-hidden="true" /><span className="block text-lg font-bold">{type.label}</span><span className="mt-1 block text-sm text-ink-soft">{type.value === "offered" ? "Partagez ce que vous maîtrisez." : "Trouvez une personne pour vous accompagner."}</span></button>)}</div>{isEdit && <p className="mt-3 text-sm text-ink-muted">Le type d'une annonce ne peut pas être modifié.</p>}{fieldError("type") && <p className={"mt-3 " + errorText}>{fieldError("type")}</p>}</fieldset>}
      {step === 2 && <div className="space-y-6"><fieldset><legend className="text-xl font-bold text-ink">Votre compétence</legend><p className="mt-1 text-sm text-ink-soft">Sélectionnez la catégorie qui décrit le mieux votre annonce.</p><div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">{skillCategories.map((category) => <button key={category.value} type="button" className={form.category === category.value ? "rounded-xl border-2 border-brand-mid bg-brand-tint p-4 text-left focus:outline-none focus:ring-4 focus:ring-brand-soft" : "rounded-xl border-2 border-line bg-surface p-4 text-left hover:border-brand-mid focus:outline-none focus:ring-4 focus:ring-brand-soft"} aria-pressed={form.category === category.value} onClick={() => update("category", category.value)}><span className="flex h-9 w-9 items-center justify-center rounded-lg" style={{ backgroundColor: category.background, color: category.color }}><i className={category.icon} aria-hidden="true" /></span><span className="mt-3 block text-sm font-semibold text-ink">{category.label}</span></button>)}</div>{fieldError("category") && <p className={"mt-3 " + errorText}>{fieldError("category")}</p>}</fieldset><Input label="Compétence spécifique" name="name" value={form.name} onChange={(event) => update("name", event.target.value)} error={fieldError("name")} hint="Par exemple : montage vidéo, guitare ou algèbre." /><div className="space-y-1.5"><label htmlFor="level" className={label}>Niveau</label><select id="level" name="level" value={form.level} onChange={(event) => update("level", event.target.value)} className={[inputBase, fieldError("level") && inputError].filter(Boolean).join(" ")} aria-invalid={Boolean(fieldError("level"))} aria-describedby={fieldError("level") ? "level-error" : undefined}>{skillLevels.map((level) => <option key={level.value} value={level.value}>{level.label}</option>)}</select>{fieldError("level") && <p id="level-error" className={errorText}>{fieldError("level")}</p>}</div></div>}
      {step === 3 && <div className="space-y-6"><div><Input label="Titre de l'annonce" name="title" value={form.title} onChange={(event) => update("title", event.target.value)} error={fieldError("title")} hint="Un titre clair qui donne envie d'en savoir plus." /></div><div className="space-y-1.5"><label htmlFor="description" className={label}>Description</label><textarea id="description" name="description" rows="5" maxLength="1000" value={form.description} onChange={(event) => update("description", event.target.value)} className={[inputBase, fieldError("description") && inputError].filter(Boolean).join(" ")} aria-invalid={Boolean(fieldError("description"))} aria-describedby={fieldError("description") ? "description-error" : "description-count"} /><div className="flex justify-between gap-4 text-sm"><span id="description-count" className="text-ink-muted">{form.description.length}/1000 caractères</span>{fieldError("description") && <span id="description-error" className={errorText}>{fieldError("description")}</span>}</div></div><div className="space-y-1.5"><label htmlFor="exchangeInReturn" className={label}>Ce que vous souhaitez en échange</label><textarea id="exchangeInReturn" name="exchangeInReturn" rows="3" maxLength="300" value={form.exchangeInReturn} onChange={(event) => update("exchangeInReturn", event.target.value)} className={[inputBase, fieldError("exchangeInReturn") && inputError].filter(Boolean).join(" ")} aria-invalid={Boolean(fieldError("exchangeInReturn"))} aria-describedby={fieldError("exchangeInReturn") ? "exchange-error" : "exchange-count"} /><div className="flex justify-between gap-4 text-sm"><span id="exchange-count" className="text-ink-muted">{form.exchangeInReturn.length}/300 caractères</span>{fieldError("exchangeInReturn") && <span id="exchange-error" className={errorText}>{fieldError("exchangeInReturn")}</span>}</div></div><fieldset><legend className={label}>Jours disponibles</legend><div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">{availabilityDays.map((day) => <label key={day.value} className="flex items-center gap-2 rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink"><input type="checkbox" checked={form.availability.days.includes(day.value)} onChange={() => toggleDay(day.value)} className="h-4 w-4 rounded border-line accent-brand focus:outline-none focus:ring-4 focus:ring-brand-soft" />{day.label}</label>)}</div>{fieldError("availability.days") && <p className={"mt-2 " + errorText}>{fieldError("availability.days")}</p>}</fieldset><div className="space-y-1.5"><label htmlFor="timeSlot" className={label}>Créneau préféré</label><select id="timeSlot" value={form.availability.timeSlot} onChange={(event) => updateAvailability("timeSlot", event.target.value)} className={inputBase}>{timeSlots.map((slot) => <option key={slot.value} value={slot.value}>{slot.label}</option>)}</select></div></div>}
      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-between"><Button type="button" variant="secondary" onClick={previousStep} disabled={step === 1 || submitting}>Retour</Button>{step < 3 ? <Button type="button" onClick={nextStep}>Suivant</Button> : <Button type="submit" loading={submitting}>{isEdit ? "Enregistrer les modifications" : "Publier l'annonce"}</Button>}</div>
    </form>
  );
}
