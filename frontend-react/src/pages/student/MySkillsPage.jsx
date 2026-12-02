import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Button from "../../components/common/Button";
import EmptyState from "../../components/common/EmptyState";
import Loader from "../../components/common/Loader";
import Modal from "../../components/common/Modal";
import Pagination from "../../components/common/Pagination";
import SkillCard from "../../components/skills/SkillCard";
import { skillTypes } from "../../data/skillOptions";
import { deleteSkill, listSkills } from "../../services/skill.service";
import { btn, btnSecondary } from "../../styles";

function mapSkillsError(error) {
  if (error.code === "NETWORK_ERROR") return "Impossible de joindre le serveur. Vérifiez votre connexion et réessayez.";
  if (error.code === "NOT_FOUND") return "Cette annonce est introuvable.";
  return "Une erreur est survenue. Veuillez réessayer.";
}

export default function MySkillsPage() {
  const navigate = useNavigate();
  const [type, setType] = useState("");
  const [page, setPage] = useState(1);
  const [result, setResult] = useState({ skills: [], pagination: { page: 1, limit: 9, total: 0, pages: 1 } });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [skillToDelete, setSkillToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    async function loadSkills() {
      setLoading(true);
      setError("");
      try {
        const response = await listSkills({ mine: true, type, page, limit: 9 }, { signal: controller.signal });
        if (!controller.signal.aborted) setResult(response);
      } catch (requestError) {
        if (requestError.name !== "AbortError" && !controller.signal.aborted) setError(mapSkillsError(requestError));
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    loadSkills();
    return () => controller.abort();
  }, [page, reloadKey, type]);

  function selectType(nextType) {
    setType(nextType);
    setPage(1);
  }

  async function confirmDelete() {
    if (!skillToDelete) return;
    setDeleting(true);
    setDeleteError("");
    try {
      await deleteSkill(skillToDelete.id);
      setSkillToDelete(null);
      setNotice("Annonce supprimée.");
      setReloadKey((current) => current + 1);
    } catch (requestError) {
      setDeleteError(mapSkillsError(requestError));
    } finally {
      setDeleting(false);
    }
  }

  return (
    <section className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"><div><p className="text-sm font-semibold uppercase tracking-wider text-ink-muted">Mon espace</p><h1 className="mt-2 text-3xl font-bold text-ink">Mes annonces</h1><p className="mt-2 text-ink-soft">Gérez les compétences que vous proposez ou recherchez.</p></div><Link to="/app/skills/new" className={btn}><i className="fa-solid fa-plus" aria-hidden="true" />Publier une annonce</Link></div>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrer mes annonces"><button type="button" className={type === "" ? "rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-ink focus:outline-none focus:ring-4 focus:ring-brand-soft" : "rounded-lg border border-line bg-surface px-4 py-2 text-sm font-semibold text-ink-soft hover:bg-canvas focus:outline-none focus:ring-4 focus:ring-brand-soft"} aria-pressed={type === ""} onClick={() => selectType("")}>Toutes</button>{skillTypes.map((option) => <button key={option.value} type="button" className={type === option.value ? "rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-ink focus:outline-none focus:ring-4 focus:ring-brand-soft" : "rounded-lg border border-line bg-surface px-4 py-2 text-sm font-semibold text-ink-soft hover:bg-canvas focus:outline-none focus:ring-4 focus:ring-brand-soft"} aria-pressed={type === option.value} onClick={() => selectType(option.value)}>{option.label}</button>)}</div>
      {notice && <p role="status" className="rounded-lg border border-brand-mid bg-brand-tint px-4 py-3 text-sm text-ink">{notice}</p>}
      {error && <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-6 text-red-700"><p>{error}</p><Button type="button" variant="secondary" className="mt-4" onClick={() => setReloadKey((current) => current + 1)}>Réessayer</Button></div>}
      {!error && loading && <Loader label="Chargement de vos annonces…" />}
      {!error && !loading && result.skills.length === 0 && <EmptyState title="Vous n'avez pas encore d'annonce" message="Publiez une compétence à proposer ou à rechercher pour commencer." actionLabel="Publier une annonce" onAction={() => navigate("/app/skills/new")} />}
      {!error && !loading && result.skills.length > 0 && <><div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">{result.skills.map((skill) => <SkillCard key={skill.id} skill={skill} actions={<><Link to={`/app/skills/${skill.id}/edit`} className={btnSecondary + " px-4 py-2 text-sm"}>Modifier</Link><Button type="button" variant="secondary" className="border-danger px-4 py-2 text-sm text-danger hover:border-danger" onClick={() => { setSkillToDelete(skill); setDeleteError(""); }}>Supprimer</Button></>} />)}</div><Pagination page={result.pagination?.page} pages={result.pagination?.pages} total={result.pagination?.total} onChange={setPage} /></>}
      {skillToDelete && <Modal title="Supprimer l'annonce" onClose={() => !deleting && setSkillToDelete(null)}><div className="space-y-5"><p className="text-ink-soft">Voulez-vous vraiment supprimer l'annonce <span className="font-semibold text-ink">{skillToDelete.title}</span> ? Cette action est définitive.</p>{deleteError && <p role="alert" className="text-sm font-medium text-danger">{deleteError}</p>}<div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end"><Button type="button" variant="secondary" disabled={deleting} onClick={() => setSkillToDelete(null)}>Annuler</Button><Button type="button" variant="danger" loading={deleting} onClick={confirmDelete}>Supprimer</Button></div></div></Modal>}
    </section>
  );
}
