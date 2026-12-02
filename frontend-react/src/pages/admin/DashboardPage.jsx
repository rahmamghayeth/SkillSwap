import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Button from "../../components/common/Button";
import Loader from "../../components/common/Loader";
import { getDashboard } from "../../services/admin.service";
import { exchangeStatusByValue } from "../../data/skillOptions";
import { card } from "../../styles";

export default function DashboardPage() {
  const [dashboard, setDashboard] = useState(null);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  useEffect(() => { const controller = new AbortController(); async function load() { setError(""); try { const response = await getDashboard({ signal: controller.signal }); if (!controller.signal.aborted) setDashboard(response); } catch (requestError) { if (!controller.signal.aborted && requestError.name !== "AbortError") setError(requestError.code === "NETWORK_ERROR" ? "Impossible de joindre le serveur." : "Impossible de charger le tableau de bord."); } } load(); return () => controller.abort(); }, [reloadKey]);
  const stats = dashboard?.stats;
  const groups = [{ title: "Utilisateurs", href: "/admin/users", items: [["Total", stats?.users?.total], ["Étudiants", stats?.users?.students], ["Suspendus", stats?.users?.suspended], ["Nouveaux sur 7 jours", stats?.users?.newLast7Days]] }, { title: "Annonces", href: "/admin/exchanges", items: [["Total", stats?.skills?.total], ["Proposées", stats?.skills?.offered], ["Recherchées", stats?.skills?.wanted]] }, { title: "Signalements ouverts", href: "/admin/reports", items: [["À traiter", stats?.reports?.open]] }, { title: "Avis", href: "/admin/exchanges", items: [["Total", stats?.reviews?.total]] }];
  return (
    <section className="space-y-6">
      <div>
        <p className="text-sm font-semibold uppercase tracking-wider text-ink-muted">Administration</p>
        <h1 className="mt-2 text-3xl font-bold text-ink">Tableau de bord</h1>
      </div>
      {error && <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-5 text-red-700">{error}<Button type="button" variant="secondary" className="ml-4 px-4 py-2 text-sm" onClick={() => setReloadKey((current) => current + 1)}>Réessayer</Button></div>}
      {!error && !dashboard && <Loader label="Chargement du tableau de bord…" />}
      {!error && dashboard && <><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{groups.map((group) => <Link key={group.title} to={group.href} className={`${card} p-5 transition hover:-translate-y-0.5 hover:border-brand-mid focus:outline-none focus:ring-4 focus:ring-brand-soft`}><h2 className="font-bold text-ink">{group.title}</h2><dl className="mt-4 space-y-2">{group.items.map(([label, value]) => <div key={label} className="flex justify-between gap-3 text-sm"><dt className="text-ink-soft">{label}</dt><dd className="font-bold text-ink">{value ?? 0}</dd></div>)}</dl></Link>)}</div><section className={`${card} p-5`}><h2 className="text-xl font-bold text-ink">Échanges</h2><div className="mt-4 flex flex-wrap gap-2"><span className="text-2xl font-bold text-ink">{stats.exchanges?.total ?? 0}</span>{Object.entries(stats.exchanges || {}).filter(([key]) => key !== "total").map(([status, value]) => <span key={status} className={exchangeStatusByValue[status]?.className || "rounded-full bg-stone-100 px-3 py-1 text-xs font-semibold text-ink-soft"}>{exchangeStatusByValue[status]?.label || status}: {value}</span>)}</div><Link to="/admin/exchanges" className="mt-4 inline-block text-sm font-semibold text-ink underline hover:no-underline">Voir les échanges</Link></section></>}
    </section>
  );
}
