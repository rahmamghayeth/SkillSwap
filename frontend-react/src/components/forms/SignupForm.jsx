import { useState } from "react";
import Button from "../common/Button";
import Input from "../common/Input";
import { errorText } from "../../styles";

function validate(data) {
  const errors = {};

  if (!data.firstName.trim()) errors.firstName = "Le prénom est requis.";
  if (!data.lastName.trim()) errors.lastName = "Le nom est requis.";
  if (!data.email.trim()) errors.email = "L'adresse e-mail est requise.";
  else if (!data.email.includes("@") || !data.email.includes(".")) errors.email = "Saisissez une adresse e-mail valide.";
  if (data.password.length < 8 || data.password.length > 72) errors.password = "Le mot de passe doit contenir entre 8 et 72 caractères.";
  if (data.confirmPassword !== data.password) errors.confirmPassword = "Les mots de passe ne correspondent pas.";
  if (!data.acceptTerms) errors.acceptTerms = "Vous devez accepter les conditions d'utilisation.";

  return errors;
}

export default function SignupForm({ onSubmit, submitting, serverError }) {
  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    email: "",
    password: "",
    confirmPassword: "",
    university: "",
    city: "",
    acceptTerms: false
  });
  const [errors, setErrors] = useState({});

  function handleChange(event) {
    const { name, type, checked, value } = event.target;
    setForm((current) => ({ ...current, [name]: type === "checkbox" ? checked : value }));
    setErrors((current) => ({ ...current, [name]: undefined }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const validationErrors = validate(form);
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) return;

    const payload = {
      firstName: form.firstName,
      lastName: form.lastName,
      email: form.email,
      password: form.password,
      university: form.university,
      city: form.city
    };
    await onSubmit(payload);
  }

  const fieldError = (name) => errors[name] || serverError?.fields?.[name];

  return (
    <form className="space-y-5" onSubmit={handleSubmit} noValidate>
      {serverError?.form && <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{serverError.form}</div>}
      <div className="grid gap-5 sm:grid-cols-2">
        <Input label="Prénom" name="firstName" autoComplete="given-name" value={form.firstName} onChange={handleChange} error={fieldError("firstName")} />
        <Input label="Nom" name="lastName" autoComplete="family-name" value={form.lastName} onChange={handleChange} error={fieldError("lastName")} />
      </div>
      <Input label="Adresse e-mail" name="email" type="email" autoComplete="email" value={form.email} onChange={handleChange} error={fieldError("email")} />
      <Input label="Mot de passe" name="password" type="password" autoComplete="new-password" value={form.password} onChange={handleChange} error={fieldError("password")} hint="Entre 8 et 72 caractères." />
      <Input label="Confirmer le mot de passe" name="confirmPassword" type="password" autoComplete="new-password" value={form.confirmPassword} onChange={handleChange} error={fieldError("confirmPassword")} />
      <div className="grid gap-5 sm:grid-cols-2">
        <Input label="Université" name="university" autoComplete="organization" value={form.university} onChange={handleChange} error={fieldError("university")} />
        <Input label="Ville" name="city" autoComplete="address-level2" value={form.city} onChange={handleChange} error={fieldError("city")} />
      </div>
      <div>
        <label className="flex items-start gap-3 text-sm text-ink">
          <input name="acceptTerms" type="checkbox" checked={form.acceptTerms} onChange={handleChange} aria-invalid={Boolean(fieldError("acceptTerms"))} aria-describedby={fieldError("acceptTerms") ? "acceptTerms-error" : undefined} className="mt-1 h-4 w-4 rounded border-line accent-brand focus:outline-none focus:ring-4 focus:ring-brand-soft" />
          <span>J'accepte les conditions d'utilisation</span>
        </label>
        {fieldError("acceptTerms") && <p id="acceptTerms-error" className={"mt-2 " + errorText}>{fieldError("acceptTerms")}</p>}
      </div>
      <Button type="submit" className="w-full" loading={submitting}>Créer mon compte</Button>
    </form>
  );
}
