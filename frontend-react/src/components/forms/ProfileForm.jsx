import { useState } from "react";
import Button from "../common/Button";
import Input from "../common/Input";
import { errorText, inputBase, inputError, label } from "../../styles";

function createInitialValues(user) {
  return { firstName: user?.firstName || "", lastName: user?.lastName || "", university: user?.university || "", city: user?.city || "", bio: user?.bio || "", profilePicture: user?.profilePicture || "" };
}

function isHttpsUrl(value) {
  return /^https:\/\/.+/i.test(value.trim());
}

function initials(data) {
  return `${data.firstName?.trim().charAt(0) || ""}${data.lastName?.trim().charAt(0) || ""}`.toUpperCase() || "?";
}

function validate(data) {
  const errors = {};
  if (!data.firstName.trim() || data.firstName.trim().length > 60) errors.firstName = "Le prénom doit contenir entre 1 et 60 caractères.";
  if (!data.lastName.trim() || data.lastName.trim().length > 60) errors.lastName = "Le nom doit contenir entre 1 et 60 caractères.";
  if (data.university.length > 120) errors.university = "L'université ne peut pas dépasser 120 caractères.";
  if (data.city.length > 80) errors.city = "La ville ne peut pas dépasser 80 caractères.";
  if (data.bio.length > 500) errors.bio = "La biographie ne peut pas dépasser 500 caractères.";
  if (data.profilePicture && (!isHttpsUrl(data.profilePicture) || data.profilePicture.length > 500)) errors.profilePicture = "Ajoutez une URL HTTPS de 500 caractères maximum, ou laissez ce champ vide.";
  return errors;
}

export default function ProfileForm({ user, onSubmit, submitting, serverError, fieldErrors = {} }) {
  const [form, setForm] = useState(() => createInitialValues(user));
  const [errors, setErrors] = useState({});
  const previewUrl = isHttpsUrl(form.profilePicture) ? form.profilePicture : "";

  function fieldError(name) {
    return errors[name] || fieldErrors[name];
  }

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: undefined }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const validationErrors = validate(form);
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) return;
    await onSubmit({ firstName: form.firstName.trim(), lastName: form.lastName.trim(), university: form.university.trim(), city: form.city.trim(), bio: form.bio.trim(), profilePicture: form.profilePicture.trim() });
  }

  return (
    <form className="space-y-6" onSubmit={handleSubmit} noValidate>
      {serverError && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{serverError}</p>}
      <div className="flex items-center gap-4 rounded-xl border border-line bg-canvas p-4"><div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full bg-brand text-lg font-bold text-ink">{previewUrl ? <img src={previewUrl} alt="Aperçu de votre profil" className="h-full w-full object-cover" /> : initials(form)}</div><div><p className="font-semibold text-ink">Votre photo de profil</p><p className="text-sm text-ink-soft">Ajoutez une image HTTPS ou utilisez vos initiales.</p></div></div>
      <div className="grid gap-5 sm:grid-cols-2"><Input label="Prénom" name="firstName" autoComplete="given-name" value={form.firstName} onChange={handleChange} error={fieldError("firstName")} /><Input label="Nom" name="lastName" autoComplete="family-name" value={form.lastName} onChange={handleChange} error={fieldError("lastName")} /></div>
      <div className="space-y-1.5"><label htmlFor="profile-email" className={label}>Adresse e-mail</label><input id="profile-email" value={user?.email || ""} readOnly className={inputBase + " cursor-not-allowed bg-canvas text-ink-muted"} /><p className="text-sm text-ink-muted">L'adresse e-mail ne peut pas être modifiée ici.</p></div>
      <div className="grid gap-5 sm:grid-cols-2"><Input label="Université" name="university" autoComplete="organization" value={form.university} onChange={handleChange} error={fieldError("university")} /><Input label="Ville" name="city" autoComplete="address-level2" value={form.city} onChange={handleChange} error={fieldError("city")} /></div>
      <Input label="URL de la photo" name="profilePicture" type="url" placeholder="https://exemple.com/photo.jpg" value={form.profilePicture} onChange={handleChange} error={fieldError("profilePicture")} hint="Facultatif. Utilisez une adresse HTTPS." />
      <div className="space-y-1.5"><label htmlFor="bio" className={label}>Biographie</label><textarea id="bio" name="bio" rows="5" value={form.bio} onChange={handleChange} maxLength="500" className={[inputBase, fieldError("bio") && inputError].filter(Boolean).join(" ")} aria-invalid={Boolean(fieldError("bio"))} aria-describedby={fieldError("bio") ? "bio-error" : "bio-count"} /><div className="flex justify-between gap-4 text-sm"><span id="bio-count" className="text-ink-muted">{form.bio.length}/500 caractères</span>{fieldError("bio") && <span id="bio-error" className={errorText}>{fieldError("bio")}</span>}</div></div>
      <div className="flex justify-end"><Button type="submit" loading={submitting}>Enregistrer le profil</Button></div>
    </form>
  );
}
