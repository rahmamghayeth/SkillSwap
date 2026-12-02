import Button from "./Button";

export default function EmptyState({ title, message, actionLabel, onAction }) {
  return (
    <div className="rounded-xl border border-dashed border-line bg-surface px-6 py-12 text-center">
      <i className="fa-regular fa-folder-open mb-4 text-3xl text-ink-muted" aria-hidden="true" />
      <h2 className="text-lg font-bold text-ink">{title}</h2>
      {message && <p className="mx-auto mt-2 max-w-md text-ink-soft">{message}</p>}
      {actionLabel && onAction && <Button variant="secondary" className="mt-5" onClick={onAction}>{actionLabel}</Button>}
    </div>
  );
}
