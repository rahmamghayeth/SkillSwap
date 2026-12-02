import Button from "./Button";

export default function Pagination({ page, pages, total, itemLabel = "annonce", onChange }) {
  const totalPages = Math.max(1, pages || 1);
  const currentPage = Math.min(Math.max(1, page || 1), totalPages);

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-line bg-surface p-4 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-sm text-ink-soft">{total || 0} {itemLabel}{(total || 0) > 1 ? "s" : ""} au total</p>
      <div className="flex items-center gap-3">
        <Button type="button" variant="secondary" className="px-4 py-2 text-sm" disabled={currentPage <= 1} aria-label="Page précédente" onClick={() => onChange(currentPage - 1)}>Précédent</Button>
        <span className="text-sm font-semibold text-ink" aria-live="polite">Page {currentPage} sur {totalPages}</span>
        <Button type="button" variant="secondary" className="px-4 py-2 text-sm" disabled={currentPage >= totalPages} aria-label="Page suivante" onClick={() => onChange(currentPage + 1)}>Suivant</Button>
      </div>
    </div>
  );
}
