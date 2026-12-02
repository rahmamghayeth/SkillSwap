
import { errorText, inputBase, inputError, label as labelClass } from "../../styles";

export default function Input({ label, id, name, error, hint, className = "", ...props }) {
  const inputId = id || name;
  const hintId = hint ? inputId + "-hint" : undefined;
  const errorId = error ? inputId + "-error" : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(" ") || undefined;

  return (
    <div className="space-y-1.5">
      {label && <label htmlFor={inputId} className={labelClass}>{label}</label>}
      <input
        id={inputId}
        name={name}
        className={[inputBase, error && inputError, className].filter(Boolean).join(" ")}
        aria-invalid={Boolean(error)}
        aria-describedby={describedBy}
        {...props}
      />
      {hint && <p id={hintId} className="text-sm text-ink-muted">{hint}</p>}
      {error && <p id={errorId} className={errorText}>{error}</p>}
    </div>
  );
}
