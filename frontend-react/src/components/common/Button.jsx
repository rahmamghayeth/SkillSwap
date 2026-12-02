import { btn, btnDanger, btnSecondary } from "../../styles";

const variantClasses = {
  primary: btn,
  secondary: btnSecondary,
  danger: btnDanger
};

export default function Button({ variant = "primary", loading = false, disabled = false, children, className = "", ...rest }) {
  return (
    <button
      className={[variantClasses[variant] || btn, className].filter(Boolean).join(" ")}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...rest}
    >
      {loading && <i className="fa-solid fa-spinner animate-spin" aria-hidden="true" />}
      {loading ? "Chargement…" : children}
    </button>
  );
}
