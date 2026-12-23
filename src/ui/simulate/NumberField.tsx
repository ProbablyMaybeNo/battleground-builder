export default function NumberField({ label, value, onChange, min, max, step = 1 }: {
  label: string; value: number; onChange: (n: number) => void; min?: number; max?: number; step?: number | 'any';
}) {
  return <label>{label}<input type="number" required value={Number.isNaN(value) ? '' : value}
    min={min} max={max} step={step} onChange={e => onChange(e.target.valueAsNumber)}/></label>;
}
