import { useState } from "react";
import Button from "../common/Button";
import Input from "../common/Input";
import { errorText, inputBase, inputError, label } from "../../styles";

const ALLOWED_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_IMAGE_BYTES = 1024 * 1024;

function createInitialValues(user) {
  return { firstName: user?.firstName || "", lastName: user?.lastName || "", university: user?.university || "", city: user?.city || "", bio: user?.bio || "", profilePicture: user?.profilePicture || "" };
}

function isProfileImage(value) {
  return /^https:\/\//i.test(value || "") || /^data:image\/(?:png|jpeg|webp);base64,[a-z0-9+/]+={0,2}$/i.test(value || "");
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
  if (data.profilePicture && !isProfileImage(data.profilePicture)) errors.profilePicture = "Choisissez une image PNG, JPEG ou WebP valide.";
  return errors;
}

export default function ProfileForm({ user, onSubmit, submitting, serverError, fieldErrors = {} }) {
  const [form, setForm] = useState(() => createInitialValues(user));
  const [errors, setErrors] = useState({});
  const [selectedFileName, setSelectedFileName] = useState("");
  const previewUrl = isProfileImage(form.profilePicture) ? form.profilePicture : "";

  function fieldError(name) {
    return errors[name] || fieldErrors[name];
  }

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: undefined }));
  }

  function handleImageChange(event) {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
      setErrors((current) => ({ ...current, profilePicture: "Choisissez une image PNG, JPEG ou WebP." }));
      event.target.value = "";
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setErrors((current) => ({ ...current, profilePicture: "L'image ne doit pas dépasser 1 Mo." }));
      event.target.value = "";
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const image = typeof reader.result === "string" ? reader.result : "";
      if (!isProfileImage(image)) {
        setErrors((current) => ({ ...current, profilePicture: "Cette image ne peut pas être lue." }));
        return;
      }
      setForm((current) => ({ ...current, profilePicture: image }));
      setSelectedFileName(file.name);
      setErrors((current) => ({ ...current, profilePicture: undefined }));
    };
    reader.onerror = () => setErrors((current) => ({ ...current, profilePicture: "Cette image ne peut pas être lue." }));
    reader.readAsDataURL(file);
  }

  function removeImage() {
    setForm((current) => ({ ...current, profilePicture: "" }));
    setSelectedFileName("");
    setErrors((current) => ({ ...current, profilePicture: undefined }));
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
      <div className="flex items-center gap-4 rounded-xl border border-line bg-canvas p-4"><div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full bg-brand text-lg font-bold text-ink">{previewUrl ? <img src={previewUrl} alt="Aperçu de votre profil" className="h-full w-full object-cover" /> : initials(form)}</div><div><p className="font-semibold text-ink">Votre photo de profil</p><p className="text-sm text-ink-soft">Choisissez une image depuis votre ordinateur, ou utilisez vos initiales.</p></div></div>
      <div className="grid gap-5 sm:grid-cols-2"><Input label="Prénom" name="firstName" autoComplete="given-name" value={form.firstName} onChange={handleChange} error={fieldError("firstName")} /><Input label="Nom" name="lastName" autoComplete="family-name" value={form.lastName} onChange={handleChange} error={fieldError("lastName")} /></div>
      <div className="space-y-1.5"><label htmlFor="profile-email" className={label}>Adresse e-mail</label><input id="profile-email" value={user?.email || ""} readOnly className={inputBase + " cursor-not-allowed bg-canvas text-ink-muted"} /><p className="text-sm text-ink-muted">L'adresse e-mail ne peut pas être modifiée ici.</p></div>
      <div className="grid gap-5 sm:grid-cols-2"><Input label="Université" name="university" autoComplete="organization" value={form.university} onChange={handleChange} error={fieldError("university")} /><Input label="Ville" name="city" autoComplete="address-level2" value={form.city} onChange={handleChange} error={fieldError("city")} /></div>
      <div className="space-y-1.5"><label htmlFor="profile-picture" className={label}>Photo de profil</label><input id="profile-picture" name="profilePicture" type="file" accept="image/jpeg,image/png,image/webp" onChange={handleImageChange} className={[inputBase, "cursor-pointer file:mr-4 file:rounded-md file:border-0 file:bg-brand file:px-3 file:py-2 file:font-semibold file:text-ink hover:file:bg-brand-deep", fieldError("profilePicture") && inputError].filter(Boolean).join(" ")} aria-invalid={Boolean(fieldError("profilePicture"))} aria-describedby="profile-picture-hint profile-picture-error" /><div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm"><span id="profile-picture-hint" className="text-ink-muted">PNG, JPEG ou WebP · 1 Mo maximum.</span>{selectedFileName && <span className="text-ink-soft">{selectedFileName}</span>}{previewUrl && <button type="button" className="font-semibold text-ink underline decoration-brand decoration-2 underline-offset-4" onClick={removeImage}>Supprimer la photo</button>}{fieldError("profilePicture") && <span id="profile-picture-error" className={errorText}>{fieldError("profilePicture")}</span>}</div></div>
      <div className="space-y-1.5"><label htmlFor="bio" className={label}>Biographie</label><textarea id="bio" name="bio" rows="5" value={form.bio} onChange={handleChange} maxLength="500" className={[inputBase, fieldError("bio") && inputError].filter(Boolean).join(" ")} aria-invalid={Boolean(fieldError("bio"))} aria-describedby={fieldError("bio") ? "bio-error" : "bio-count"} /><div className="flex justify-between gap-4 text-sm"><span id="bio-count" className="text-ink-muted">{form.bio.length}/500 caractères</span>{fieldError("bio") && <span id="bio-error" className={errorText}>{fieldError("bio")}</span>}</div></div>
      <div className="flex justify-end"><Button type="submit" loading={submitting}>Enregistrer le profil</Button></div>
    </form>
  );
}
