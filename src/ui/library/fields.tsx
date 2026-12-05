/** Library form fields. They update the draft as the user types, and show their own problem underneath. */
import { createContext, useContext, useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { Field, FieldShell, Select, describedBy } from '../components';
import type { Issue } from './validation';

export const IssuesContext = createContext<Issue[]>([]);
export const useFieldError = (key: string | undefined) => useContext(IssuesContext).find(issue => issue.key === key)?.message;

export function TextInput({ field, label, value, onChange, help, autoFocus = false, placeholder, maxLength = 200 }: { field?: string; label: string; value: string; onChange: (value: string) => void; help?: ReactNode; autoFocus?: boolean; placeholder?: string; maxLength?: number }) {
  const error = useFieldError(field);
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => { if (autoFocus) { ref.current?.focus(); ref.current?.select(); } }, [autoFocus]);
  const key = useId();
  return <FieldShell id={key} label={label} help={help} error={error}>
    <input ref={ref} id={key} value={value} maxLength={maxLength} placeholder={placeholder} data-field={field} onChange={event => onChange(event.target.value)} aria-invalid={error ? true : undefined} aria-describedby={describedBy(key, help, error)} />
  </FieldShell>;
}

/**
 * A number that keeps what is being typed. Leaving the field with a value outside the allowed range
 * changes it to the nearest allowed value and says so under the field.
 */
export function NumberInput({ field, label, value, onChange, min, max, step = 1, suffix, help, changedFrom }: { field?: string; label: string; value: number; onChange: (value: number) => void; min?: number; max?: number; step?: number; suffix?: string; help?: ReactNode; changedFrom?: number }) {
  const error = useFieldError(field);
  const show = (n: number) => Number.isFinite(n) ? String(n) : '';
  const [text, setText] = useState(show(value));
  const [note, setNote] = useState('');
  const typed = useRef(value);
  useEffect(() => { if (!Object.is(value, typed.current)) { typed.current = value; setText(show(value)); setNote(''); } }, [value]);
  const emit = (n: number) => { typed.current = n; if (!Object.is(n, value)) onChange(n); };
  const commit = () => {
    const n = text.trim() === '' ? Number.NaN : Number(text);
    if (!Number.isFinite(n)) return;
    const allowed = Math.min(max ?? n, Math.max(min ?? n, n));
    if (allowed === n) return;
    setText(String(allowed));
    setNote(`Changed from ${n} to ${allowed}. ${min !== undefined && max !== undefined ? `Allowed range is ${min} to ${max}.` : min !== undefined ? `The lowest allowed value is ${min}.` : `The highest allowed value is ${max}.`}`);
    emit(allowed);
  };
  const key = useId();
  // `changedFrom` is the saved value; it is noted while the new one is blocked by a problem.
  const change = note || (error && changedFrom !== undefined ? `Changed from ${changedFrom} to ${value}.` : '');
  const detail = change ? <><span className="lib-clamped" role="status"><span aria-hidden="true">! </span>{change}</span></> : help;
  return <FieldShell id={key} label={suffix ? `${label} (${suffix})` : label} help={detail} error={error}>
    <input id={key} aria-label={label} type="number" inputMode="decimal" min={min} max={max} step={step === 1 ? 1 : 'any'} value={text} data-field={field}
      onChange={event => { const raw = event.target.value; setText(raw); setNote(''); emit(raw.trim() === '' ? Number.NaN : Number(raw)); }}
      onBlur={commit} onKeyDown={event => { if (event.key === 'Enter') commit(); }} aria-invalid={error ? true : undefined} aria-describedby={describedBy(key, detail, error)} />
  </FieldShell>;
}

export function SelectInput({ field, label, value, onChange, children, help, ariaLabel }: { field?: string; label: string; value: string; onChange: (value: string) => void; children: ReactNode; help?: ReactNode; ariaLabel?: string }) {
  const error = useFieldError(field);
  return <Select label={label} aria-label={ariaLabel ?? label} value={value} help={help} error={error} data-field={field} onChange={event => onChange(event.target.value)}>{children}</Select>;
}

export const splitTags = (value: string): string[] => [...new Set(value.split(',').map(tag => tag.trim()).filter(Boolean))];

/** Comma-separated list. The typed text is kept as typed; the draft gets the tidy list. */
export function TagsInput({ field, label, value, onChange }: { field?: string; label: string; value: string[]; onChange: (value: string[]) => void }) {
  const [text, setText] = useState(value.join(', '));
  const error = useFieldError(field);
  return <Field label={label} help="Separate tags with commas." value={text} error={error} data-field={field} onChange={event => { setText(event.target.value); onChange(splitTags(event.target.value)); }} onBlur={() => setText(splitTags(text).join(', '))} />;
}

export function Section({ title, children }: { title: string; children: ReactNode }) {
  const id = useId();
  return <section className="lib-section" aria-labelledby={id}><h3 id={id}>{title}</h3>{children}</section>;
}
