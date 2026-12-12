import { useId, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes, type InputHTMLAttributes } from "react";

type FieldProps = {
  label: string;
  error?: string;
  hint?: string;
};

function useFieldIds(id: string | undefined) {
  const generated = useId();
  const fieldId = id ?? generated;
  return { fieldId, errorId: `${fieldId}-error`, hintId: `${fieldId}-hint` };
}

function describedBy(hint: string | undefined, error: string | undefined, hintId: string, errorId: string) {
  return [hint ? hintId : undefined, error ? errorId : undefined].filter(Boolean).join(" ") || undefined;
}

export function Input({ label, error, hint, id, ...props }: FieldProps & InputHTMLAttributes<HTMLInputElement>) {
  const ids = useFieldIds(id);
  return (
    <div className="pulse-field">
      <label className="pulse-label" htmlFor={ids.fieldId}>
        {label}
      </label>
      <input
        aria-describedby={describedBy(hint, error, ids.hintId, ids.errorId)}
        aria-invalid={error ? true : undefined}
        className="pulse-input"
        id={ids.fieldId}
        {...props}
      />
      {hint ? (
        <p className="pulse-compact" id={ids.hintId}>
          {hint}
        </p>
      ) : null}
      {error ? (
        <p className="pulse-field-error" id={ids.errorId}>
          {error}
        </p>
      ) : null}
    </div>
  );
}

export function Textarea({
  label,
  error,
  hint,
  id,
  ...props
}: FieldProps & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const ids = useFieldIds(id);
  return (
    <div className="pulse-field">
      <label className="pulse-label" htmlFor={ids.fieldId}>
        {label}
      </label>
      <textarea
        aria-describedby={describedBy(hint, error, ids.hintId, ids.errorId)}
        aria-invalid={error ? true : undefined}
        className="pulse-textarea"
        id={ids.fieldId}
        {...props}
      />
      {hint ? (
        <p className="pulse-compact" id={ids.hintId}>
          {hint}
        </p>
      ) : null}
      {error ? (
        <p className="pulse-field-error" id={ids.errorId}>
          {error}
        </p>
      ) : null}
    </div>
  );
}

export function Select({
  label,
  error,
  hint,
  id,
  children,
  ...props
}: FieldProps & SelectHTMLAttributes<HTMLSelectElement> & { children: ReactNode }) {
  const ids = useFieldIds(id);
  return (
    <div className="pulse-field">
      <label className="pulse-label" htmlFor={ids.fieldId}>
        {label}
      </label>
      <select
        aria-describedby={describedBy(hint, error, ids.hintId, ids.errorId)}
        aria-invalid={error ? true : undefined}
        className="pulse-select"
        id={ids.fieldId}
        {...props}
      >
        {children}
      </select>
      {hint ? (
        <p className="pulse-compact" id={ids.hintId}>
          {hint}
        </p>
      ) : null}
      {error ? (
        <p className="pulse-field-error" id={ids.errorId}>
          {error}
        </p>
      ) : null}
    </div>
  );
}
