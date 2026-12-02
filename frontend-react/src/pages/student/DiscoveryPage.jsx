import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Button from "../../components/common/Button";
import ProposeExchangeModal from "../../components/exchanges/ProposeExchangeModal";
import EmptyState from "../../components/common/EmptyState";
import Loader from "../../components/common/Loader";
import Pagination from "../../components/common/Pagination";
import SkillFilters from "../../components/skills/SkillFilters";
import SkillCard from "../../components/skills/SkillCard";
import UserProfileModal from "../../components/users/UserProfileModal";
import useDebounce from "../../hooks/useDebounce";
import useAuth from "../../hooks/useAuth";
import { listSkills } from "../../services/skill.service";

function mapDiscoveryError(error) {
  if (error.code === "NETWORK_ERROR") return "Impossible de joindre le serveur. Vérifiez votre connexion et réessayez.";
  if (error.code === "VALIDATION_ERROR") return "Les filtres sélectionnés sont invalides.";
  return "Impossible de charger les annonces pour le moment.";
}

export default function DiscoveryPage() {
  const { user } = useAuth();
  const [filters, setFilters] = useState({ q: "", type: "", category: "", level: "" });
  const [page, setPage] = useState(1);
  const [result, setResult] = useState({ skills: [], pagination: { page: 1, limit: 9, total: 0, pages: 1 } });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [profileUserId, setProfileUserId] = useState(null);
  const [selectedSkill, setSelectedSkill] = useState(null);
  const [successMessage, setSuccessMessage] = useState("");
  const debouncedQuery = useDebounce(filters.q, 300);

  useEffect(() => {
    const controller = new AbortController();
    async function loadSkills() {
      setLoading(true);
      setError("");
      try {
        const response = await listSkills({ q: debouncedQuery, type: filters.type, category: filters.category, level: filters.level, page, limit: 9 }, { signal: controller.signal });
        if (!controller.signal.aborted) setResult(response);
      } catch (requestError) {
        if (requestError.name !== "AbortError" && !controller.signal.aborted) setError(mapDiscoveryError(requestError));
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    loadSkills();
    return () => controller.abort();
  }, [debouncedQuery, filters.category, filters.level, filters.type, page, reloadKey]);

  function handleFiltersChange(nextFilters) {
    setFilters(nextFilters);
    setPage(1);
  }

  return (
    <section className="space-y-6">
      <div><p className="text-sm font-semibold uppercase tracking-wider text-ink-muted">Communauté</p><h1 className="mt-2 text-3xl font-bold text-ink">Annonces</h1><p className="mt-2 text-ink-soft">Découvrez les compétences proposées et les besoins de la communauté.</p></div>
      <SkillFilters filters={filters} onChange={handleFiltersChange} />
      {successMessage && <p className="rounded-xl border border-brand-mid bg-brand-tint p-4 text-sm font-semibold text-ink">{successMessage} <Link to="/app/exchanges" className="underline underline-offset-2">Voir mes échanges</Link></p>}
      {error && <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-6 text-red-700"><p>{error}</p><Button type="button" variant="secondary" className="mt-4" onClick={() => setReloadKey((current) => current + 1)}>Réessayer</Button></div>}
      {!error && loading && <Loader label="Chargement des annonces…" />}
      {!error && !loading && result.skills.length === 0 && <EmptyState title="Aucune annonce trouvée" message="Aucune annonce ne correspond à votre recherche." />}
      {!error && !loading && result.skills.length > 0 && <><div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">{result.skills.map((skill) => <SkillCard key={skill.id} skill={skill} onViewOwner={setProfileUserId} actions={skill.owner && <Button type="button" className="px-4 py-2 text-sm" disabled={user?.role === "admin"} title={user?.role === "admin" ? "Réservé aux étudiants" : undefined} onClick={() => setSelectedSkill(skill)}>Proposer un échange</Button>} />)}</div><Pagination page={result.pagination?.page} pages={result.pagination?.pages} total={result.pagination?.total} onChange={setPage} /></>}
      {profileUserId && <UserProfileModal userId={profileUserId} onClose={() => setProfileUserId(null)} />}
      {selectedSkill && <ProposeExchangeModal targetUserId={selectedSkill.owner.id} targetUserName={selectedSkill.owner.firstName} initialTargetId={selectedSkill.id} onClose={() => setSelectedSkill(null)} onCreated={() => setSuccessMessage(`Demande envoyée à ${selectedSkill.owner.firstName}.`)} />}
    </section>
  );
}
