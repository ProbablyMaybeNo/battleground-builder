/** The state is always spelled out ("On"/"Off"); an unavailable switch shows its reason on the same row. */
export function Switch({ label, checked, onChange, disabled = false, reason, detail }: { label: string; checked: boolean; onChange: (checked: boolean) => void; disabled?: boolean; reason?: string; detail?: string }) {
  return <button type="button" role="switch" aria-checked={checked} aria-label={label} disabled={disabled} className="ui-switch" onClick={() => onChange(!checked)}>
    <span className="ui-switch-label">{label}{disabled && reason ? <small>{reason}</small> : detail && <small className="ui-switch-detail">{detail}</small>}</span>
    <span className="ui-switch-state" aria-hidden="true">{checked ? 'On' : 'Off'}</span>
    <span className="ui-switch-track" aria-hidden="true"><i /></span>
  </button>;
}
