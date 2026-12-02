export default function Loader({ label = "Chargement…" }) {
  return (
    <div className="flex min-h-32 items-center justify-center gap-3 text-ink-soft" role="status" aria-live="polite">
      <i className="fa-solid fa-spinner animate-spin text-xl" aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}
