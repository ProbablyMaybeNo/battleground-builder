import { useId, type ReactNode, type SelectHTMLAttributes } from 'react';
import { FieldShell, describedBy } from './Field';

export function Select({ label, help, error, id, children, ...select }: SelectHTMLAttributes<HTMLSelectElement> & { label: string; help?: ReactNode; error?: string }) {
  const generated = useId(), key = id ?? generated;
  return <FieldShell id={key} label={label} help={help} error={error}>
    <select {...select} id={key} aria-invalid={error ? true : undefined} aria-describedby={describedBy(key, help, error)}>{children}</select>
  </FieldShell>;
}
