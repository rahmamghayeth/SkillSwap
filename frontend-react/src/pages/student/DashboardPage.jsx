import { useEffect, useState } from "react";
import useAuth from "../../hooks/useAuth";
import { Link } from "react-router-dom";
import Avatar from "../../components/common/Avatar";
import Button from "../../components/common/Button";
import Loader from "../../components/common/Loader";
import { getMyDashboard } from "../../services/user.service";
import { card } from "../../styles";

export default function DashboardPage() {
  const { user } = useAuth();
  const [dashboard, setDashboard] = useState(null);
  const [now] = useState(() => Date.now());
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  useEffect(() => { const controller = new AbortController(); async function load() { setError(""); try { const response = await getMyDashboard({ signal: controller.signal }); if (!controller.signal.aborted) setDashboard(response); } catch (requestError) { if (!controller.signal.aborted && requestError.name !== "AbortError") setError(requestError.code === "NETWORK_ERROR" ? "Impossible de joindre le serveur." : "Impossible de charger le tableau de bord."); } } load(); return () => controller.abort(); }, [reloadKey]);
  const stats = dashboard?.stats;
  const statCards = [{ label: "Mes annonces", value: stats?.activeSkills }, { label: "Conversations", value: stats?.conversations }, { label: "Messages non lus", value: stats?.unreadMessages }, { label: "Échanges terminés", value: stats?.completedExchanges }, { label: "Demandes en attente", value: stats?.pendingReceived }];

  return (
    <section className="space-y-6">
      <div>
        <p className="text-sm font-semibold uppercase tracking-wider text-ink-muted">Mon espace</p>
        <h1 className="mt-2 text-3xl font-bold text-ink">Bienvenue, {user?.firstName}</h1>
      </div>
      {error && <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-5 text-red-700">{error}<Button type="button" variant="secondary" className="ml-4 px-4 py-2 text-sm" onClick={() => setReloadKey((current) => current + 1)}>Réessayer</Button></div>}
      {!error && !dashboard && <Loader label="Chargement du tableau de bord…" />}
      {!error && dashboard && <><div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">{statCards.map((item) => <article key={item.label} className="rounded-xl border border-line border-t-4 border-brand-mid bg-surface p-5"><p className="text-sm font-semibold text-ink-soft">{item.label}</p><p className="mt-2 text-3xl font-bold text-ink">{item.value ?? 0}</p></article>)}</div><section className={`${card} p-5`}><div className="flex items-center justify-between gap-3"><h2 className="text-xl font-bold text-ink">Demandes récentes</h2><Link to="/app/exchanges" className="text-sm font-semibold text-ink underline hover:no-underline">Voir tout</Link></div>{dashboard.recentRequests?.length ? <div className="mt-3 divide-y divide-line">{dashboard.recentRequests.map((exchange) => { const other = exchange.myRole === "requester" ? exchange.receiver : exchange.requester; return <Link key={exchange.id} to="/app/exchanges" className="flex items-center gap-3 py-3 hover:bg-canvas"><Avatar user={other} size="sm" /><div className="min-w-0 flex-1"><p className="truncate font-semibold text-ink">{other?.firstName} {other?.lastName}</p><p className="truncate text-sm text-ink-soft">{exchange.offeredSkill?.title || "Annonce"} → {exchange.targetSkill?.title || "Annonce"}</p></div><time className="text-xs text-ink-muted">{exchange.createdAt ? new Intl.RelativeTimeFormat("fr-FR", { numeric: "auto" }).format(Math.round((new Date(exchange.createdAt) - now) / 86400000), "day") : ""}</time></Link>; })}</div> : <p className="mt-3 text-ink-soft">Aucune demande récente.</p>}</section></>}
      <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
        <article className={card + " p-6"}>
          <h2 className="text-xl font-bold text-ink">Vos informations</h2>
          <dl className="mt-5 space-y-4 text-sm">
            <div><dt className="font-semibold text-ink-muted">Nom</dt><dd className="mt-1 text-ink">{user?.firstName} {user?.lastName}</dd></div>
            <div><dt className="font-semibold text-ink-muted">E-mail</dt><dd className="mt-1 text-ink">{user?.email}</dd></div>
            <div><dt className="font-semibold text-ink-muted">Ville</dt><dd className="mt-1 text-ink">{user?.city || "Non renseignée"}</dd></div>
            <div><dt className="font-semibold text-ink-muted">Université</dt><dd className="mt-1 text-ink">{user?.university || "Non renseignée"}</dd></div>
          </dl>
        </article>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
          <Link to="/app/skills" className="rounded-xl border border-line bg-surface p-5 transition hover:-translate-y-0.5 hover:border-brand-mid focus:outline-none focus:ring-4 focus:ring-brand-soft"><i className="fa-solid fa-list-check text-xl text-ink" aria-hidden="true" /><h2 className="mt-3 font-bold text-ink">Mes annonces</h2><p className="mt-1 text-sm text-ink-soft">Publiez et gérez vos compétences.</p></Link>
          <Link to="/app/discover" className="rounded-xl border border-line bg-surface p-5 transition hover:-translate-y-0.5 hover:border-brand-mid focus:outline-none focus:ring-4 focus:ring-brand-soft"><i className="fa-solid fa-compass text-xl text-ink" aria-hidden="true" /><h2 className="mt-3 font-bold text-ink">Découvrir les annonces</h2><p className="mt-1 text-sm text-ink-soft">Parcourez les compétences de la communauté.</p></Link>
          <Link to="/app/matching" className="rounded-xl border border-line bg-surface p-5 transition hover:-translate-y-0.5 hover:border-brand-mid focus:outline-none focus:ring-4 focus:ring-brand-soft"><i className="fa-solid fa-people-arrows-left-right text-xl text-ink" aria-hidden="true" /><h2 className="mt-3 font-bold text-ink">Mes correspondances</h2><p className="mt-1 text-sm text-ink-soft">Trouvez des étudiants avec qui échanger.</p></Link>
          <Link to="/app/exchanges" className="rounded-xl border border-line bg-surface p-5 transition hover:-translate-y-0.5 hover:border-brand-mid focus:outline-none focus:ring-4 focus:ring-brand-soft"><i className="fa-solid fa-arrows-rotate text-xl text-ink" aria-hidden="true" /><h2 className="mt-3 font-bold text-ink">Mes échanges</h2><p className="mt-1 text-sm text-ink-soft">Suivez vos demandes et vos échanges.</p></Link>
          <Link to="/app/messages" className="rounded-xl border border-line bg-surface p-5 transition hover:-translate-y-0.5 hover:border-brand-mid focus:outline-none focus:ring-4 focus:ring-brand-soft"><i className="fa-regular fa-comments text-xl text-ink" aria-hidden="true" /><h2 className="mt-3 font-bold text-ink">Mes messages</h2><p className="mt-1 text-sm text-ink-soft">Échangez avec les autres étudiants.</p></Link>
          <Link to="/app/profile" className="rounded-xl border border-line bg-surface p-5 transition hover:-translate-y-0.5 hover:border-brand-mid focus:outline-none focus:ring-4 focus:ring-brand-soft"><i className="fa-regular fa-user text-xl text-ink" aria-hidden="true" /><h2 className="mt-3 font-bold text-ink">Mon profil</h2><p className="mt-1 text-sm text-ink-soft">Mettez à jour vos informations.</p></Link>
        </div>
      </div>
    </section>
  );
}
