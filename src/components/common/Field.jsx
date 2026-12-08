import { useId, useState } from "react";
import { Eye, EyeOff } from "lucide-react";

export function Field({ label, hint, error, required, htmlFor, children, className = "" }) {
  return (
    <div className={`field ${className}`.trim()}>
      {label && (
        <label htmlFor={htmlFor}>
          {label}
          {required && <span className="required-mark"> *</span>}
        </label>
      )}
      {children}
      {hint && !error && <p className="field-hint">{hint}</p>}
      {error && <p className="field-error" role="alert">{error}</p>}
    </div>
  );
}

export function TextInput({ label, hint, error, required, id, type = "text", ...props }) {
  const autoId = useId();
  const fieldId = id || autoId;

  return (
    <Field label={label} hint={hint} error={error} required={required} htmlFor={fieldId}>
      <input id={fieldId} type={type} required={required} aria-invalid={error ? "true" : undefined} className={error ? "input-error" : ""} {...props} />
    </Field>
  );
}

export function PasswordInput({ label, hint, error, required, id, ...props }) {
  const autoId = useId();
  const fieldId = id || autoId;
  const [visible, setVisible] = useState(false);

  return (
    <Field label={label} hint={hint} error={error} required={required} htmlFor={fieldId}>
      <div className="input-with-action">
        <input
          id={fieldId}
          type={visible ? "text" : "password"}
          required={required}
          aria-invalid={error ? "true" : undefined}
          className={error ? "input-error" : ""}
          {...props}
        />
        <button
          type="button"
          className="input-action"
          onClick={() => setVisible((value) => !value)}
          aria-label={visible ? "Hide password" : "Show password"}
        >
          {visible ? <EyeOff size={17} /> : <Eye size={17} />}
        </button>
      </div>
    </Field>
  );
}

export function SelectInput({ label, hint, error, required, id, children, ...props }) {
  const autoId = useId();
  const fieldId = id || autoId;

  return (
    <Field label={label} hint={hint} error={error} required={required} htmlFor={fieldId}>
      <select id={fieldId} required={required} aria-invalid={error ? "true" : undefined} className={`select${error ? " input-error" : ""}`} {...props}>
        {children}
      </select>
    </Field>
  );
}

export function TextareaInput({ label, hint, error, required, id, ...props }) {
  const autoId = useId();
  const fieldId = id || autoId;

  return (
    <Field label={label} hint={hint} error={error} required={required} htmlFor={fieldId}>
      <textarea id={fieldId} required={required} aria-invalid={error ? "true" : undefined} className={error ? "input-error" : ""} {...props} />
    </Field>
  );
}
