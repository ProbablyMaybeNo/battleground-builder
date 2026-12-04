import { useId, type InputHTMLAttributes, type ReactNode } from 'react';

export function FieldShell({ id, label, help, error, children }: { id: string; label: string; help?: ReactNode; error?: string; children: ReactNode }) {
  return <div className="ui-field">
    <label htmlFor={id}>{label}</label>
    {children}
    {help && <p id={`${id}-help`} className="ui-field-help">{help}</p>}
    {error && <p id={`${id}-error`} className="ui-field-error"><span aria-hidden="true">✗ </span>{error}</p>}
  </div>;
}

export const describedBy = (id: string, help?: ReactNode, error?: string) => [help && `${id}-help`, error && `${id}-error`].filter(Boolean).join(' ') || undefined;

export function Field({ label, help, error, id, ...input }: InputHTMLAttributes<HTMLInputElement> & { label: string; help?: ReactNode; error?: string }) {
  const generated = useId(), key = id ?? generated;
  return <FieldShell id={key} label={label} help={help} error={error}>
    <input {...input} id={key} aria-invalid={error ? true : undefined} aria-describedby={describedBy(key, help, error)} />
  </FieldShell>;
}
