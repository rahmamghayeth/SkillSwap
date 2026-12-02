import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import EmptyState from "../../components/common/EmptyState";
import Loader from "../../components/common/Loader";
import Pagination from "../../components/common/Pagination";
import MatchCard from "../../components/matching/MatchCard";
import ProposeExchangeModal from "../../components/exchanges/ProposeExchangeModal";
import UserProfileModal from "../../components/users/UserProfileModal";
import useAuth from "../../hooks/useAuth";
import { btn } from "../../styles";
import { listMatches } from "../../services/matching.service";

function mapMatchingError(error) {
  if (error.code === "NETWORK_ERROR") return "Impossible de joindre le serveur. Vérifiez votre connexion et réessayez.";
  return "Impossible de charger vos correspondances pour le moment.";
}

export default function MatchingPage() {
  const { user } = useAuth();
  const [mutualOnly, setMutualOnly] = useState(false);
  const [page, setPage] = useState(1);
  const [result, setResult] = useState({ matches: [], pagination: { page: 1, limit: 8, total: 0, pages: 1 } });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [profileUserId, setProfileUserId] = useState(null);
  const [selectedMatch, setSelectedMatch] = useState(null);
  const [successMessage, setSuccessMessage] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    async function loadMatches() {
      setLoading(true);
      setError("");
      try {
        const response = await listMatches({ mutualOnly, page, limit: 8, signal: controller.signal });
        if (!controller.signal.aborted) setResult(response);
      } catch (requestError) {
        if (requestError.name !== "AbortError" && !controller.signal.aborted) setError(mapMatchingError(requestError));
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    loadMatches();
    return () => controller.abort();
  }, [mutualOnly, page, reloadKey]);

  function handleMutualOnlyChange(event) {
    setMutualOnly(event.target.checked);
    setPage(1);
  }

  return (
    <section className="space-y-6">
      <div><p className="text-sm font-semibold uppercase tracking-wider text-ink-muted">Communauté</p><h1 className="mt-2 text-3xl font-bold text-ink">Mes correspondances</h1><p className="mt-2 text-ink-soft">Des étudiants dont les compétences correspondent aux vôtres.</p></div>
      <label className="inline-flex cursor-pointer items-center gap-3 rounded-xl border border-line bg-surface px-4 py-3 text-sm font-semibold text-ink"><input type="checkbox" checked={mutualOnly} onChange={handleMutualOnlyChange} className="h-4 w-4 rounded border-line accent-brand" />Échanges mutuels uniquement</label>
      {successMessage && <p className="rounded-xl border border-brand-mid bg-brand-tint p-4 text-sm font-semibold text-ink">{successMessage} <Link to="/app/exchanges" className="underline underline-offset-2">Voir mes échanges</Link></p>}
      {error && <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-6 text-red-700"><p>{error}</p><button type="button" className="mt-4 rounded-lg border-2 border-red-200 px-4 py-2 font-semibold focus:outline-none focus:ring-4 focus:ring-red-100" onClick={() => setReloadKey((current) => current + 1)}>Réessayer</button></div>}
      {!error && loading && <Loader label="Chargement des correspondances…" />}
      {!error && !loading && result.matches.length === 0 && <EmptyState title="Aucune correspondance pour le moment" message="Publiez ce que vous proposez et ce que vous cherchez pour trouver des correspondances." actionLabel={null} />}
      {!error && !loading && result.matches.length === 0 && <div className="flex justify-center"><Link to="/app/skills/new" className={btn}>Publier une annonce</Link></div>}
      {!error && !loading && result.matches.length > 0 && <><div className="grid gap-5 lg:grid-cols-2">{result.matches.map((match) => <MatchCard key={match.user.id} match={match} onViewProfile={setProfileUserId} onPropose={setSelectedMatch} proposeDisabled={user?.role === "admin"} />)}</div><Pagination page={result.pagination?.page} pages={result.pagination?.pages} total={result.pagination?.total} onChange={setPage} /></>}
      {profileUserId && <UserProfileModal userId={profileUserId} onClose={() => setProfileUserId(null)} />}
      {selectedMatch && <ProposeExchangeModal targetUserId={selectedMatch.user.id} targetUserName={selectedMatch.user.firstName} initialTargetId={selectedMatch.canTeachYou?.[0]?.id} initialOfferedId={selectedMatch.wantsFromYou?.[0]?.id} onClose={() => setSelectedMatch(null)} onCreated={() => setSuccessMessage(`Demande envoyée à ${selectedMatch.user.firstName}.`)} />}
    </section>
  );
}
