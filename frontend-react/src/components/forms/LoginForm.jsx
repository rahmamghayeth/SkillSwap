import { useState } from "react";
import Button from "../common/Button";
import Input from "../common/Input";

function validate(data) {
  const errors = {};

  if (!data.email.trim()) errors.email = "L'adresse e-mail est requise.";
  else if (!data.email.includes("@") || !data.email.includes(".")) errors.email = "Saisissez une adresse e-mail valide.";
  if (!data.password) errors.password = "Le mot de passe est requis.";

  return errors;
}

export default function LoginForm({ onSubmit, submitting, serverError }) {
  const [form, setForm] = useState({ email: "", password: "" });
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
    await onSubmit(form);
  }

  const emailError = errors.email || serverError?.fields?.email;
  const passwordError = errors.password || serverError?.fields?.password;

  return (
    <form className="space-y-5" onSubmit={handleSubmit} noValidate>
      {serverError?.form && <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{serverError.form}</div>}
      <Input label="Adresse e-mail" name="email" type="email" autoComplete="email" value={form.email} onChange={handleChange} error={emailError} />
      <Input label="Mot de passe" name="password" type="password" autoComplete="current-password" value={form.password} onChange={handleChange} error={passwordError} />
      <Button type="submit" className="w-full" loading={submitting}>Se connecter</Button>
    </form>
  );
}
