import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import useAuth from "../../hooks/useAuth";
import useMessaging from "../../hooks/useMessaging";
import { btn } from "../../styles";

export default function Navbar() {
  const { user, status, logout } = useAuth();
  const messaging = useMessaging();
  const [isOpen, setIsOpen] = useState(false);
  const navigate = useNavigate();

  async function handleLogout() {
    await logout();
    setIsOpen(false);
    navigate("/", { replace: true });
  }

  function closeMenu() {
    setIsOpen(false);
  }

  function renderLinks(mobile = false) {
    const sharedClass = mobile ? "block rounded-lg px-3 py-2 font-semibold text-ink hover:bg-canvas focus:outline-none focus:ring-4 focus:ring-brand-soft" : "rounded-lg px-3 py-2 font-semibold text-ink hover:bg-canvas focus:outline-none focus:ring-4 focus:ring-brand-soft";
    const signupClass = mobile ? btn + " w-full" : btn + " px-4 py-2";

    if (status === "authenticated" && user?.role === "admin") {
      return (
        <>
          <Link to="/admin" className={sharedClass} onClick={closeMenu}>Administration</Link>
          <Link to="/admin/users" className={sharedClass} onClick={closeMenu}>Utilisateurs</Link>
          <Link to="/admin/reports" className={sharedClass} onClick={closeMenu}>Signalements</Link>
          <Link to="/admin/exchanges" className={sharedClass} onClick={closeMenu}>Échanges</Link>
          <button type="button" className={sharedClass} onClick={handleLogout}>Déconnexion</button>
        </>
      );
    }

    if (status === "authenticated") {
      return (
        <>
          <Link to="/app" className={sharedClass} onClick={closeMenu}>Tableau de bord</Link>
          <Link to="/app/discover" className={sharedClass} onClick={closeMenu}>Annonces</Link>
          <Link to="/app/matching" className={sharedClass} onClick={closeMenu}>Correspondances</Link>
          <Link to="/app/exchanges" className={sharedClass} onClick={closeMenu}>Échanges</Link>
          <Link to="/app/messages" className={sharedClass} onClick={closeMenu}>Messages{messaging?.unreadTotal > 0 && <span className="ml-1 inline-flex min-w-5 items-center justify-center rounded-full bg-brand px-1 text-xs font-bold text-ink" aria-label={`${messaging.unreadTotal} messages non lus`}>{messaging.unreadTotal}</span>}</Link>
          <Link to="/app/skills" className={sharedClass} onClick={closeMenu}>Mes annonces</Link>
          <Link to="/app/profile" className={sharedClass} onClick={closeMenu}>Profil</Link>
          <button type="button" className={sharedClass} onClick={handleLogout}>Déconnexion</button>
        </>
      );
    }

    return (
      <>
        <Link to="/" className={sharedClass} onClick={closeMenu}>Accueil</Link>
        <Link to="/login" className={sharedClass} onClick={closeMenu}>Connexion</Link>
        <Link to="/signup" className={signupClass} onClick={closeMenu}>Inscription</Link>
      </>
    );
  }

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-surface/95 backdrop-blur">
      <nav className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-8" aria-label="Navigation principale">
        <Link to="/" className="flex items-center gap-2 text-xl font-bold text-ink" onClick={closeMenu}>
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand text-ink" aria-hidden="true">
            <i className="fa-solid fa-arrows-rotate" />
          </span>
          SkillSwap
        </Link>
        <div className="hidden items-center gap-2 md:flex">{renderLinks()}</div>
        <button type="button" className="rounded-lg p-2 text-ink focus:outline-none focus:ring-4 focus:ring-brand-soft md:hidden" aria-expanded={isOpen} aria-controls="mobile-navigation" aria-label="Afficher la navigation" onClick={() => setIsOpen((current) => !current)}>
          <i className={isOpen ? "fa-solid fa-xmark text-xl" : "fa-solid fa-bars text-xl"} aria-hidden="true" />
        </button>
      </nav>
      {isOpen && <div id="mobile-navigation" className="border-t border-line bg-surface px-4 py-3 sm:px-8 md:hidden"><div className="mx-auto grid max-w-6xl gap-2">{renderLinks(true)}</div></div>}
    </header>
  );
}
