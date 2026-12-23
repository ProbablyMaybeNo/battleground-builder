export default function NumberField({ label, value, onChange, min, max, step = 1 }: {
  label: string; value: number; onChange: (n: number) => void; min?: number; max?: number; step?: number | 'any';
}) {
  return <label>{label}<input aria-label={label} type="number" required value={Number.isNaN(value) ? '' : value}
    min={min} max={max} step={step} onChange={e => onChange(e.target.valueAsNumber)}/>
    <span className="sim-number-error" role="alert">⚠ {step === 'any' ? 'Enter a number' : 'Enter a whole number'}
      {min !== undefined && ' ≥ ' + min}{max !== undefined && ' and ≤ ' + max}</span>
  </label>;
}
