/** Segmented cells plus a number, so the reading never depends on colour. Label resources as consumption. */
export function Meter({ label, value, max, text = `${value} / ${max}`, cells = 10 }: { label: string; value: number; max: number; text?: string; cells?: number }) {
  const ratio = max > 0 ? Math.min(1, Math.max(0, value / max)) : 0;
  const filled = Math.round(ratio * cells);
  const level = ratio > 0.9 ? 'high' : ratio > 0.7 ? 'medium' : 'low';
  return <div className="ui-meter" data-level={level}>
    <span>{label}</span>
    <div role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={max} aria-valuenow={Math.min(max, Math.max(0, value))} aria-valuetext={text}>
      {Array.from({ length: cells }, (_, index) => <i key={index} data-filled={index < filled || undefined} />)}
    </div>
    <b>{text}</b>
  </div>;
}
