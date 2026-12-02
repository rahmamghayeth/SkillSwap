import { Link } from "react-router-dom";
import useAuth from "../hooks/useAuth";
import { homeCategories, homeSteps } from "../data/home";
import { btn, btnSecondary, card } from "../styles";

export default function HomePage() {
  const { status, user } = useAuth();
  const spacePath = user?.role === "admin" ? "/admin" : "/app";

  return (
    <div className="space-y-20 py-8 sm:py-12">
      <section className="grid gap-10 py-8 lg:grid-cols-[1.2fr_0.8fr] lg:items-center lg:py-16">
        <div>
          <span className="inline-flex rounded-full bg-ink px-4 py-1.5 text-sm font-semibold text-white">Une communauté qui avance ensemble</span>
          <h1 className="mt-6 max-w-3xl text-4xl font-bold leading-tight text-ink sm:text-5xl lg:text-6xl">
            Échangez vos compétences, <span className="relative z-0 inline-block whitespace-nowrap before:absolute before:inset-x-0 before:bottom-1 before:-z-10 before:h-4 before:bg-brand">grandissez ensemble</span>
          </h1>
          <p className="mt-6 max-w-2xl text-lg text-ink-soft">SkillSwap relie les étudiants qui souhaitent apprendre, transmettre et progresser grâce à l'entraide.</p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            {status === "authenticated" ? (
              <Link to={spacePath} className={btn}>Mon espace</Link>
            ) : (
              <Link to="/signup" className={btn}>Commencer</Link>
            )}
            <Link to="/login" className={btnSecondary}>Se connecter</Link>
          </div>
        </div>
        <div className="rounded-xl border border-line bg-brand-tint p-6 sm:p-8">
          <div className="rounded-xl bg-surface p-6 shadow-sm">
            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-brand text-ink">
              <i className="fa-solid fa-handshake-angle text-xl" aria-hidden="true" />
            </div>
            <h2 className="mt-5 text-2xl font-bold text-ink">Votre savoir a de la valeur</h2>
            <p className="mt-3 text-ink-soft">Proposez ce que vous maîtrisez et découvrez les compétences qui vous inspirent.</p>
          </div>
        </div>
      </section>

      <section aria-labelledby="how-it-works">
        <div className="max-w-2xl">
          <p className="text-sm font-semibold uppercase tracking-wider text-ink-muted">Simple et humain</p>
          <h2 id="how-it-works" className="mt-2 text-3xl font-bold text-ink sm:text-4xl">Comment ça marche</h2>
        </div>
        <div className="mt-8 grid gap-5 md:grid-cols-3">
          {homeSteps.map((step) => (
            <article key={step.number} className={card + " p-6"}>
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-brand text-sm font-bold text-ink">{step.number}</span>
              <h3 className="mt-5 text-xl font-bold text-ink">{step.title}</h3>
              <p className="mt-2 text-ink-soft">{step.description}</p>
            </article>
          ))}
        </div>
      </section>

      <section aria-labelledby="categories">
        <div className="max-w-2xl">
          <p className="text-sm font-semibold uppercase tracking-wider text-ink-muted">À explorer</p>
          <h2 id="categories" className="mt-2 text-3xl font-bold text-ink sm:text-4xl">Explorer les catégories</h2>
        </div>
        <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          {homeCategories.map((category) => (
            <article key={category.title} className={card + " p-5 text-center"}>
              <span className={"mx-auto flex h-12 w-12 items-center justify-center rounded-xl text-xl " + category.className}>
                <i className={category.icon} aria-hidden="true" />
              </span>
              <h3 className="mt-4 text-sm font-bold text-ink">{category.title}</h3>
            </article>
          ))}
        </div>
      </section>

      <section className="rounded-xl bg-ink px-6 py-12 text-center sm:px-10">
        <h2 className="text-3xl font-bold text-white sm:text-4xl">Prêt à apprendre autrement ?</h2>
        <p className="mx-auto mt-4 max-w-2xl text-stone-300">Rejoignez une communauté d'étudiants qui s'entraident pour aller plus loin.</p>
        <Link to={status === "authenticated" ? spacePath : "/signup"} className={btn + " mt-7"}>{status === "authenticated" ? "Mon espace" : "Créer mon compte"}</Link>
      </section>
    </div>
  );
}
