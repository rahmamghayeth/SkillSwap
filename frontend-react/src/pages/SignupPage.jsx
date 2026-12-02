import { Link, useLocation, useNavigate } from "react-router-dom";
import { useState } from "react";
import SignupForm from "../components/forms/SignupForm";
import useAuth from "../hooks/useAuth";
import mapAuthError from "../utils/authError";
import { card } from "../styles";

export default function SignupPage() {
  const { register } = useAuth();
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState(null);
  const location = useLocation();
  const navigate = useNavigate();

  async function handleSubmit(data) {
    setSubmitting(true);
    setServerError(null);
    try {
      const result = await register(data);
      const fallbackPath = result.user.role === "admin" ? "/admin" : "/app";
      navigate(location.state?.from || fallbackPath, { replace: true });
    } catch (error) {
      setServerError(mapAuthError(error));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="mx-auto max-w-md py-6 sm:py-12">
      <div className={card + " p-6 sm:p-8"}>
        <h1 className="text-3xl font-bold text-ink">Créer un compte</h1>
        <p className="mt-2 text-ink-soft">Commencez à échanger vos compétences avec d'autres étudiants.</p>
        <div className="mt-7"><SignupForm onSubmit={handleSubmit} submitting={submitting} serverError={serverError} /></div>
        <p className="mt-6 text-center text-sm text-ink-soft">Vous avez déjà un compte ? <Link to="/login" className="font-semibold text-ink underline decoration-brand decoration-2 underline-offset-4">Connectez-vous</Link></p>
      </div>
    </section>
  );
}
