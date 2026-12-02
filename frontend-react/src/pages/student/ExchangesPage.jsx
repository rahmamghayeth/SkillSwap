import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Button from "../../components/common/Button";
import EmptyState from "../../components/common/EmptyState";
import Loader from "../../components/common/Loader";
import Pagination from "../../components/common/Pagination";
import ExchangeCard from "../../components/exchanges/ExchangeCard";
import { exchangeStatuses } from "../../data/skillOptions";
import { listExchanges } from "../../services/exchange.service";
import { inputBase } from "../../styles";

function mapExchangesError(error) {
  if (error.code === "NETWORK_ERROR") return "Impossible de joindre le serveur. Vérifiez votre connexion et réessayez.";
  return "Impossible de charger vos échanges pour le moment.";
}

export default function ExchangesPage() {
  const [direction, setDirection] = useState("received");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [result, setResult] = useState({ exchanges: [], pagination: { page: 1, limit: 8, total: 0, pages: 1 } });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    async function loadExchanges() {
      setLoading(true);
      setError("");
      try {
        const response = await listExchanges({ status, direction, page, limit: 8, signal: controller.signal });
        if (!controller.signal.aborted) setResult(response);
      } catch (requestError) {
        if (requestError.name !== "AbortError" && !controller.signal.aborted) setError(mapExchangesError(requestError));
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    loadExchanges();
    return () => controller.abort();
  }, [direction, page, reloadKey, status]);

  function selectDirection(nextDirection) {
    setDirection(nextDirection);
    setPage(1);
  }

  function selectStatus(event) {
    setStatus(event.target.value);
    setPage(1);
  }

  function handleChange(updatedExchange) {
    setResult((current) => {
      const shouldRemove = status && updatedExchange.status !== status;
      const exchanges = shouldRemove ? current.exchanges.filter((exchange) => exchange.id !== updatedExchange.id) : current.exchanges.map((exchange) => exchange.id === updatedExchange.id ? updatedExchange : exchange);
      return { ...current, exchanges, pagination: { ...current.pagination, total: Math.max(0, (current.pagination?.total || 0) - (shouldRemove ? 1 : 0)) } };
    });
  }

  return <section className="space-y-6">
    <div><p className="text-sm font-semibold uppercase tracking-wider text-ink-muted">Communauté</p><h1 className="mt-2 text-3xl font-bold text-ink">Mes échanges</h1><p className="mt-2 text-ink-soft">Suivez et gérez vos demandes d'échange.</p></div>
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"><div role="tablist" aria-label="Direction des échanges" className="flex rounded-lg border border-line bg-surface p-1"><button type="button" role="tab" aria-selected={direction === "received"} className={direction === "received" ? "rounded-md bg-brand px-4 py-2 text-sm font-semibold text-ink focus:outline-none focus:ring-4 focus:ring-brand-soft" : "rounded-md px-4 py-2 text-sm font-semibold text-ink-soft focus:outline-none focus:ring-4 focus:ring-brand-soft"} onClick={() => selectDirection("received")}>Reçues</button><button type="button" role="tab" aria-selected={direction === "sent"} className={direction === "sent" ? "rounded-md bg-brand px-4 py-2 text-sm font-semibold text-ink focus:outline-none focus:ring-4 focus:ring-brand-soft" : "rounded-md px-4 py-2 text-sm font-semibold text-ink-soft focus:outline-none focus:ring-4 focus:ring-brand-soft"} onClick={() => selectDirection("sent")}>Envoyées</button></div><div><label htmlFor="exchange-status" className="block text-sm font-semibold text-ink">Statut</label><select id="exchange-status" value={status} onChange={selectStatus} className={`${inputBase} mt-1 py-2`}><option value="">Tous</option>{exchangeStatuses.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</select></div></div>
    {error && <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-6 text-red-700"><p>{error}</p><Button type="button" variant="secondary" className="mt-4" onClick={() => setReloadKey((current) => current + 1)}>Réessayer</Button></div>}
    {!error && loading && <Loader label="Chargement des échanges…" />}
    {!error && !loading && result.exchanges.length === 0 && <><EmptyState title={direction === "received" ? "Aucune demande reçue pour le moment." : "Vous n'avez envoyé aucune demande."} message={direction === "received" ? "Les demandes que vous recevrez apparaîtront ici." : "Découvrez les annonces de la communauté pour proposer un échange."} />{direction === "sent" && <div className="flex justify-center"><Link to="/app/discover" className="inline-flex items-center justify-center rounded-lg bg-brand px-5 py-3 font-semibold text-ink transition hover:bg-brand-hover focus:outline-none focus:ring-4 focus:ring-brand-soft">Découvrir les annonces</Link></div>}</>}
    {!error && !loading && result.exchanges.length > 0 && <><div className="space-y-4">{result.exchanges.map((exchange) => <ExchangeCard key={exchange.id} exchange={exchange} onChange={handleChange} />)}</div><Pagination page={result.pagination?.page} pages={result.pagination?.pages} total={result.pagination?.total} itemLabel="demande" onChange={setPage} /></>}
  </section>;
}
