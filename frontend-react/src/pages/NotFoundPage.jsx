import { Link } from "react-router-dom";
import { btn, card } from "../styles";

export default function NotFoundPage() {
  return (
    <section className="mx-auto max-w-lg py-12 text-center">
      <div className={card + " p-8"}>
        <p className="text-sm font-semibold uppercase tracking-wider text-ink-muted">Erreur 404</p>
        <h1 className="mt-2 text-3xl font-bold text-ink">Cette page est introuvable</h1>
        <p className="mt-3 text-ink-soft">Le lien que vous avez suivi ne mène à aucune page SkillSwap.</p>
        <Link to="/" className={btn + " mt-7"}>Retour à l'accueil</Link>
      </div>
    </section>
  );
}
