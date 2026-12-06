import { useId } from 'react';

/** The state is always spelled out ("On"/"Off"); an unavailable switch shows its reason on the same row. */
export function Switch({ label, checked, onChange, disabled = false, reason, detail }: { label: string; checked: boolean; onChange: (checked: boolean) => void; disabled?: boolean; reason?: string; detail?: string }) {
  const id = useId(), description = disabled && reason ? reason : detail;
  return <button type="button" role="switch" aria-checked={checked} aria-label={label} aria-describedby={description ? id : undefined} disabled={disabled} className="ui-switch" onClick={() => onChange(!checked)}>
    <span className="ui-switch-label">{label}{description && <small id={id} className={disabled ? undefined : 'ui-switch-detail'}>{description}</small>}</span>
    <span className="ui-switch-state" aria-hidden="true">{checked ? 'On' : 'Off'}</span>
    <span className="ui-switch-track" aria-hidden="true"><i /></span>
  </button>;
}
