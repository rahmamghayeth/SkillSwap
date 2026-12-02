import Button from "../common/Button";
import StatusBadge from "../common/StatusBadge";

function formatDate(dateValue) {
  if (!dateValue) return "—";
  return new Date(dateValue).toLocaleDateString("fr-FR");
}

export default function UsersTable({ users, currentUserId, onToggleStatus }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[800px] text-left text-sm">
        <thead className="border-b border-line bg-canvas text-ink">
          <tr>
            <th scope="col" className="px-4 py-3 font-semibold">Nom</th>
            <th scope="col" className="px-4 py-3 font-semibold">E-mail</th>
            <th scope="col" className="px-4 py-3 font-semibold">Ville</th>
            <th scope="col" className="px-4 py-3 font-semibold">Rôle</th>
            <th scope="col" className="px-4 py-3 font-semibold">Statut</th>
            <th scope="col" className="px-4 py-3 font-semibold">Inscrit le</th>
            <th scope="col" className="px-4 py-3 font-semibold">Action</th>
          </tr>
        </thead>
        <tbody>
          {users.map((user) => {
            const isAdmin = user.role === "admin";
            const isCurrentUser = user.id === currentUserId;
            const disabled = isAdmin || isCurrentUser;
            const title = isCurrentUser
              ? "Vous ne pouvez pas modifier votre propre statut."
              : isAdmin
                ? "Les comptes administrateurs ne peuvent pas être modifiés."
                : undefined;
            const isSuspended = user.status === "suspended";

            return (
              <tr key={user.id} className="border-b border-line last:border-b-0">
                <td className="px-4 py-4 font-semibold text-ink">{user.firstName} {user.lastName}</td>
                <td className="px-4 py-4 text-ink-soft">{user.email}</td>
                <td className="px-4 py-4 text-ink-soft">{user.city || "—"}</td>
                <td className="px-4 py-4 text-ink-soft">{isAdmin ? "Administrateur" : "Étudiant"}</td>
                <td className="px-4 py-4"><StatusBadge status={user.status} /></td>
                <td className="px-4 py-4 text-ink-soft">{formatDate(user.createdAt)}</td>
                <td className="px-4 py-4">
                  <Button type="button" variant={isSuspended ? "secondary" : "danger"} className="px-4 py-2 text-xs" disabled={disabled} title={title} onClick={() => onToggleStatus(user)}>
                    {isSuspended ? "Réactiver" : "Suspendre"}
                  </Button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
