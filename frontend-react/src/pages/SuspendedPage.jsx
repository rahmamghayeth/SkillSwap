import { Link } from "react-router-dom";
import { btn, card } from "../styles";

export default function SuspendedPage() {
  return (
    <section className="mx-auto max-w-lg py-12 text-center">
      <div className={card + " p-8"}>
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-red-50 text-danger">
          <i className="fa-solid fa-ban text-2xl" aria-hidden="true" />
        </span>
        <h1 className="mt-5 text-3xl font-bold text-ink">Votre compte est suspendu</h1>
        <p className="mt-3 text-ink-soft">Votre accès à SkillSwap est actuellement limité. Contactez l'équipe si vous pensez qu'il s'agit d'une erreur.</p>
        <Link to="/" className={btn + " mt-7"}>Retour à l'accueil</Link>
      </div>
    </section>
  );
}
