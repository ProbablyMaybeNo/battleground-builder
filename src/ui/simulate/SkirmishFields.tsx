import { useRef, useState } from 'react';

export function Choice<T extends string>({ label, value, options, change }: {
  label: string; value: T; options: Record<T, string>; change: (value: T) => void;
}) {
  return <label>{label}<select value={value} onChange={e => change(e.target.value as T)}>
    {(Object.keys(options) as T[]).map(key => <option key={key} value={key}>{options[key]}</option>)}
  </select></label>;
}

export function Toggle({ label, value, change }: { label: string; value: boolean; change: (value: boolean) => void }) {
  return <label className="sk-toggle"><input type="checkbox" checked={value} onChange={e => change(e.target.checked)}/>{label}</label>;
}

export function Stepper({ label, value, min, max, change }: {
  label: string; value: number; min: number; max: number; change: (value: number) => void;
}) {
  const [draft, setDraft] = useState<string>();
  const field = useRef<HTMLInputElement>(null);
  function step(next: number, keyboard: boolean) {
    setDraft(undefined);
    change(Math.min(max, Math.max(min, Math.round(next))));
    if (keyboard && (next <= min || next >= max)) field.current?.focus();
  }
  return <div className="sk-stepper">
    <span>{label}</span>
    <button aria-label={'Decrease ' + label} disabled={value <= min} onClick={e => step(value - 1, e.detail === 0)}>−</button>
    <input ref={field} type="number" min={min} max={max} aria-label={label} value={draft ?? value}
      onBlur={() => setDraft(undefined)} onChange={e => {
        const input = e.target;
        setDraft(input.value);
        if (input.value && input.validity.valid) change(input.valueAsNumber);
      }}/>
    <button aria-label={'Increase ' + label} disabled={value >= max} onClick={e => step(value + 1, e.detail === 0)}>+</button>
  </div>;
}
