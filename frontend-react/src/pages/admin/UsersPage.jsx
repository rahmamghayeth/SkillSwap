import { useEffect, useState } from "react";
import Button from "../../components/common/Button";
import EmptyState from "../../components/common/EmptyState";
import Loader from "../../components/common/Loader";
import Modal from "../../components/common/Modal";
import SuspendModal from "../../components/admin/SuspendModal";
import UsersTable from "../../components/admin/UsersTable";
import useAuth from "../../hooks/useAuth";
import useDebounce from "../../hooks/useDebounce";
import { listUsers, setUserStatus } from "../../services/admin.service";
import { card, inputBase } from "../../styles";

function mapAdminError(error) {
  if (error.code === "FORBIDDEN") return "Cette action n'est pas autorisée.";
  if (error.code === "NOT_FOUND") return "Cet utilisateur est introuvable.";
  if (error.code === "VALIDATION_ERROR") return "Les informations saisies sont invalides.";
  if (error.code === "RATE_LIMITED") return "Trop de tentatives. Réessayez dans quelques minutes.";
  if (error.code === "NETWORK_ERROR") return "Impossible de joindre le serveur.";
  return "Une erreur est survenue. Veuillez réessayer.";
}

export default function UsersPage() {
  const { user } = useAuth();
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);
  const [result, setResult] = useState({ users: [], pagination: { page: 1, total: 0, pages: 1 } });
  const [loading, setLoading] = useState(true);
  const [listError, setListError] = useState("");
  const [actionError, setActionError] = useState("");
  const [notice, setNotice] = useState("");
  const [modal, setModal] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const debouncedQuery = useDebounce(query, 300);

  useEffect(() => {
    const controller = new AbortController();

    async function loadUsers() {
      setLoading(true);
      setListError("");
      try {
        const response = await listUsers({
          q: debouncedQuery,
          status: statusFilter,
          page,
          limit: 10,
          signal: controller.signal
        });
        if (!controller.signal.aborted) setResult(response);
      } catch (error) {
        if (error.name !== "AbortError" && !controller.signal.aborted) {
          setListError(mapAdminError(error));
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    loadUsers();
    return () => controller.abort();
  }, [debouncedQuery, page, reloadKey, statusFilter]);

  function refresh() {
    setReloadKey((current) => current + 1);
  }

  function handleQueryChange(event) {
    setQuery(event.target.value);
    setPage(1);
  }

  function handleStatusChange(event) {
    setStatusFilter(event.target.value);
    setPage(1);
  }

  function handleToggleStatus(targetUser) {
    setActionError("");
    setModal({ type: targetUser.status === "suspended" ? "reactivate" : "suspend", user: targetUser });
  }

  async function updateStatus(status, reason) {
    if (!modal) return;

    setSubmitting(true);
    setActionError("");
    try {
      await setUserStatus(modal.user.id, { status, reason });
      setModal(null);
      setNotice(status === "suspended" ? "Le compte a été suspendu." : "Le compte a été réactivé.");
      refresh();
    } catch (error) {
      setActionError(mapAdminError(error));
    } finally {
      setSubmitting(false);
    }
  }

  const pagination = result.pagination || {};
  const totalPages = Math.max(1, pagination.pages || 1);
  const currentPage = pagination.page || page;

  return (
    <section className="space-y-6">
      <div>
        <p className="text-sm font-semibold uppercase tracking-wider text-ink-muted">Administration</p>
        <h1 className="mt-2 text-3xl font-bold text-ink">Utilisateurs</h1>
        <p className="mt-2 text-ink-soft">Recherchez les comptes et gérez leur statut d'accès.</p>
      </div>

      <div className={card + " p-5"}>
        <div className="grid gap-4 md:grid-cols-[1fr_14rem]">
          <div>
            <label htmlFor="user-search" className="sr-only">Rechercher un utilisateur</label>
            <div className="relative">
              <i className="fa-solid fa-magnifying-glass pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-ink-muted" aria-hidden="true" />
              <input id="user-search" type="search" value={query} onChange={handleQueryChange} placeholder="Rechercher par nom ou e-mail" className={inputBase + " pl-11"} />
            </div>
          </div>
          <div>
            <label htmlFor="status-filter" className="sr-only">Filtrer par statut</label>
            <select id="status-filter" value={statusFilter} onChange={handleStatusChange} className={inputBase}>
              <option value="">Tous les statuts</option>
              <option value="active">Actifs</option>
              <option value="suspended">Suspendus</option>
            </select>
          </div>
        </div>
      </div>

      {notice && <p role="status" className="rounded-lg border border-brand-mid bg-brand-tint px-4 py-3 text-sm text-ink">{notice}</p>}
      {listError && <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-6 text-red-700"><p>{listError}</p><Button variant="secondary" className="mt-4" onClick={refresh}>Réessayer</Button></div>}
      {!listError && loading && <Loader label="Chargement des utilisateurs…" />}
      {!listError && !loading && result.users.length === 0 && <EmptyState title="Aucun utilisateur trouvé" message="Essayez de modifier votre recherche ou votre filtre." />}
      {!listError && !loading && result.users.length > 0 && (
        <>
          <div className={card}>
            <UsersTable users={result.users} currentUserId={user?.id} onToggleStatus={handleToggleStatus} />
          </div>
          <div className="flex flex-col gap-3 rounded-xl border border-line bg-surface p-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-ink-soft">{pagination.total || 0} utilisateur{(pagination.total || 0) > 1 ? "s" : ""} au total</p>
            <div className="flex items-center gap-3">
              <Button type="button" variant="secondary" className="px-4 py-2 text-sm" disabled={currentPage <= 1} onClick={() => setPage((current) => current - 1)}>Précédent</Button>
              <span className="text-sm font-semibold text-ink">Page {currentPage} sur {totalPages}</span>
              <Button type="button" variant="secondary" className="px-4 py-2 text-sm" disabled={currentPage >= totalPages} onClick={() => setPage((current) => current + 1)}>Suivant</Button>
            </div>
          </div>
        </>
      )}

      {modal?.type === "suspend" && <SuspendModal user={modal.user} onClose={() => setModal(null)} onConfirm={(reason) => updateStatus("suspended", reason)} submitting={submitting} error={actionError} />}
      {modal?.type === "reactivate" && (
        <Modal title="Réactiver le compte" onClose={() => setModal(null)}>
          <div className="space-y-5">
            <p className="text-ink-soft">Voulez-vous réactiver le compte de <span className="font-semibold text-ink">{modal.user.firstName} {modal.user.lastName}</span> ?</p>
            {actionError && <p role="alert" className="text-sm font-medium text-danger">{actionError}</p>}
            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <Button type="button" variant="secondary" onClick={() => setModal(null)} disabled={submitting}>Annuler</Button>
              <Button type="button" onClick={() => updateStatus("active")} loading={submitting}>Réactiver</Button>
            </div>
          </div>
        </Modal>
      )}
    </section>
  );
}
