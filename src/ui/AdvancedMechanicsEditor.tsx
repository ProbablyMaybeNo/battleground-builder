import { useEffect, useState } from 'react';
import { Action, NumberField } from './Controls';
import { referenceMechanics, type Comparison, type Mechanic } from '../simulation/mechanics';
import type { AdvancedCheck, FaceEffect, SandboxState } from '../simulation/advancedTypes';
import RuleEditor from './RuleEditor';
import MechanicModifiersEditor from './MechanicModifiersEditor';

type AdvancedMechanicsEditorProps = {
  advanced: AdvancedCheck;
  statNames: Array<{ id: string; name: string; value: number }>;
  actorStatNames: Array<{ id: string; name: string; value: number }>;
  targetStatNames: Array<{ id: string; name: string; value: number }>;
  sandboxState: SandboxState;
  elapsedTicks: number;
  opposed: boolean;
  mode: Mechanic['mode'];
  onChange: (advanced: AdvancedCheck) => void;
  onSandboxChange: (sandbox: SandboxState) => void;
  onElapsedTicksChange: (ticks: number) => void;
  onValidityChange?: (valid: boolean) => void;
  onLoadReference?: (mechanic: Mechanic) => void;
};

const OPS: Comparison[] = ['>=', '>', '==', '<=', '<', '!='];

export default function AdvancedMechanicsEditor({ advanced, statNames, actorStatNames, targetStatNames, sandboxState, elapsedTicks, opposed, mode, onChange, onSandboxChange, onElapsedTicksChange, onValidityChange, onLoadReference }: AdvancedMechanicsEditorProps) {
  const [references, setReferences] = useState<Mechanic[]>([]);
  const [attackerFacesValid, setAttackerFacesValid] = useState(true);
  const [defenderFacesValid, setDefenderFacesValid] = useState(true);
  useEffect(() => { setReferences(referenceMechanics()); }, []);
  useEffect(() => { if (!opposed || !advanced.defender) setDefenderFacesValid(true); }, [opposed, advanced.defender]);
  useEffect(() => { onValidityChange?.(attackerFacesValid && (!opposed || !advanced.defender || defenderFacesValid)); }, [attackerFacesValid, defenderFacesValid, opposed, advanced.defender, onValidityChange]);
  const patch = (next: Partial<AdvancedCheck>) => onChange({ ...advanced, ...next });
  return <section className="advanced-editor" aria-label="Advanced mechanics">
    <MechanicModifiersEditor modifiers={advanced.modifiers??[]} actorStats={actorStatNames} targetStats={targetStatNames} mode={mode} opposed={opposed} onChange={modifiers=>patch({modifiers:modifiers.length?modifiers:undefined})}/>
    <details className="mechanic-result" open>
      <summary><span>Advanced dice controls</span><small>Custom faces, rerolls, explosions, keep/drop</small></summary>
      <p className="hint">These controls supersede the simple reroll and explode toggles when enabled.</p>
      <DiceEffectsEditor value={advanced} onChange={patch} onFacesValidityChange={setAttackerFacesValid} />
    </details>
    {opposed && <details className="mechanic-result">
      <summary><span>Advanced opponent dice</span><small>Independent opposing pool</small></summary>
      <label className="field"><span>Advanced opponent dice enabled</span><input aria-label="Advanced opponent dice enabled" type="checkbox" checked={Boolean(advanced.defender)} onChange={event => { if (!event.target.checked) setDefenderFacesValid(true); patch({ defender: event.target.checked ? (advanced.defender ?? { mode: 'sum' }) : undefined }); }} /></label>
      {advanced.defender && <DiceEffectsEditor value={advanced.defender} onChange={next => patch({ defender: { ...advanced.defender!, ...next } })} onFacesValidityChange={setDefenderFacesValid} />}
    </details>}
    <details className="mechanic-result">
      <summary><span>Critical classification</span><small>Natural, total, or margin</small></summary>
      <label className="field"><span>Critical enabled</span><input aria-label="Critical enabled" type="checkbox" checked={Boolean(advanced.critical)} onChange={event => patch({ critical: event.target.checked ? { basis: 'natural', op: '>=', value: 6 } : undefined })} /></label>
      {advanced.critical && <><label className="field"><span>Critical basis</span><select aria-label="Critical basis" value={advanced.critical.basis} onChange={event => patch({ critical: { ...advanced.critical!, basis: event.target.value as NonNullable<AdvancedCheck['critical']>['basis'] } })}><option value="natural">Natural</option><option value="total">Total</option><option value="margin">Margin</option></select></label><div className="field-grid"><label className="field"><span>Critical operator</span><select aria-label="Critical operator" value={advanced.critical.op} onChange={event => patch({ critical: { ...advanced.critical!, op: event.target.value as Comparison } })}>{OPS.map(op => <option key={op} value={op}>{op}</option>)}</select></label><NumberField label="Critical value" value={advanced.critical.value} min={-1000000} max={1000000} onChange={value => patch({ critical: { ...advanced.critical!, value } })} /></div></>}
    </details>
    {mode === 'count_successes' && <details className="mechanic-result">
      <summary><span>Pool cancellation</span><small>Remove one success per matching face, up to the cancellation count</small></summary>
      <label className="field"><span>Cancellation enabled</span><input aria-label="Cancellation enabled" type="checkbox" checked={Boolean(advanced.cancellation)} onChange={event => patch({ cancellation: event.target.checked ? { face: 1, count: 1 } : undefined })} /></label>
      {advanced.cancellation && <div className="field-grid"><NumberField label="Cancellation face" value={advanced.cancellation.face} min={-1000000} max={1000000} step={0.1} onChange={face => patch({ cancellation: { ...advanced.cancellation!, face } })} /><NumberField label="Cancellation count" value={advanced.cancellation.count} min={1} max={20} onChange={count => patch({ cancellation: { ...advanced.cancellation!, count } })} /></div>}
     </details>}
     <details className="mechanic-result">
      <summary><span>Outcome rules</span><small>{advanced.rules?.length ?? 0} configured</small></summary>
      <RuleEditor rules={advanced.rules ?? []} statNames={statNames} onChange={rules => patch({ rules: rules.length ? rules : undefined })} />
    </details>
    <details className="mechanic-result">
      <summary><span>Sandbox state</span><small>Independent actor / target values</small></summary>
      <SandboxEditor sandboxState={sandboxState} actorStatNames={actorStatNames} targetStatNames={targetStatNames} onChange={onSandboxChange} />
      <NumberField label="Elapsed ticks" value={elapsedTicks} min={0} max={1000} onChange={onElapsedTicksChange} />
      <p className="hint">Sandbox values are used for rule checks and effects. They never modify profiles, saved content, or live units.</p>
    </details>
    {references.length > 0 && <details className="mechanic-result"><summary><span>Reference examples</span><small>Load a new independent copy</small></summary>{references.map(reference => <Action className="full" key={reference.id} onClick={() => onLoadReference?.(structuredClone(reference))}>Load {reference.name}</Action>)}</details>}
  </section>;
}

type DiceConfig = { faces?: number[]; reroll?: FaceEffect; explode?: FaceEffect; selection?: NonNullable<AdvancedCheck['selection']>; cancellation?: NonNullable<AdvancedCheck['cancellation']>; mode?: 'sum' | 'keep_highest' | 'keep_lowest' | 'count_successes'; poolThreshold?: number };
 function DiceEffectsEditor({ value, onChange, onFacesValidityChange }: { value: DiceConfig; onChange: (patch: any) => void; onFacesValidityChange?: (valid: boolean) => void }) {
  const [facesDraft, setFacesDraft] = useState((value.faces ?? []).join(', '));
  const [facesError, setFacesError] = useState('');
  useEffect(() => { setFacesDraft((value.faces ?? []).join(', ')); setFacesError(''); onFacesValidityChange?.(true); }, [value.faces, onFacesValidityChange]);
  const enabledFaces = Boolean(value.faces?.length);
  const enabledReroll = Boolean(value.reroll);
  const enabledExplode = Boolean(value.explode);
  const effect = (key: 'reroll' | 'explode', fallback: FaceEffect): FaceEffect => value[key] ?? fallback;
  return <>
    <label className="field"><span>Custom numeric faces enabled</span><input aria-label="Custom numeric faces enabled" type="checkbox" checked={enabledFaces} onChange={event => onChange({ faces: event.target.checked ? [1, 2, 3, 4, 5, 6] : undefined })} /></label>
    {enabledFaces && <label className="field"><span>Custom numeric faces (comma separated)</span><input aria-label="Custom numeric faces (comma separated)" value={facesDraft} onChange={event => setFacesDraft(event.target.value)} onBlur={() => { const entries = facesDraft.split(',').map(entry => entry.trim()); const faces = entries.map(entry => Number(entry)); if (entries.some(entry => entry === '' || !Number.isFinite(Number(entry))) || faces.length < 2) { setFacesError('Enter at least two finite numeric faces separated by commas.'); onFacesValidityChange?.(false); return; } setFacesError(''); onFacesValidityChange?.(true); onChange({ faces }); }} /></label>}{facesError && <p className="hazard-note">{facesError}</p>}
    {'mode' in value && <label className="field"><span>Combine opponent dice</span><select aria-label="Combine opponent dice" value={value.mode ?? 'sum'} onChange={event => onChange({ mode: event.target.value as 'sum' | 'keep_highest' | 'keep_lowest' | 'count_successes' })}><option value="sum">Add results</option><option value="keep_highest">Highest die</option><option value="keep_lowest">Lowest die</option><option value="count_successes">Count successes</option></select></label>}
    <label className="field"><span>Advanced reroll enabled</span><input aria-label="Advanced reroll enabled" type="checkbox" checked={enabledReroll} onChange={event => onChange({ reroll: event.target.checked ? { op: '==', value: 1, limit: 1 } : undefined })} /></label>
    {enabledReroll && <FaceEffectEditor label="Reroll" value={effect('reroll', { op: '==', value: 1, limit: 1 })} onChange={reroll => onChange({ reroll })} />}
    <label className="field"><span>Advanced explode enabled</span><input aria-label="Advanced explode enabled" type="checkbox" checked={enabledExplode} onChange={event => onChange({ explode: event.target.checked ? { op: '==', value: 6, limit: 1 } : undefined })} /></label>
    {enabledExplode && <FaceEffectEditor label="Explode" value={effect('explode', { op: '==', value: 6, limit: 1 })} onChange={explode => onChange({ explode })} />}
    {'mode' in value && value.mode === 'count_successes' && <NumberField label="Opponent pool threshold" value={value.poolThreshold ?? 4} min={-1000000} max={1000000} step={0.1} onChange={poolThreshold => onChange({ poolThreshold })} />}
    <label className="field"><span>Keep/drop mode</span><select aria-label="Keep/drop mode" value={value.selection?.mode ?? ''} onChange={event => onChange({ selection: event.target.value ? { mode: event.target.value as NonNullable<AdvancedCheck['selection']>['mode'], count: value.selection?.count ?? 1 } : undefined })}><option value="">Keep all</option><option value="keep_highest">Keep highest</option><option value="keep_lowest">Keep lowest</option><option value="drop_highest">Drop highest</option><option value="drop_lowest">Drop lowest</option></select></label>{value.selection && <NumberField label="Keep/drop count" value={value.selection.count} min={1} max={200} onChange={count => onChange({ selection: { ...value.selection!, count } })} />}
    {'mode' in value && value.mode === 'count_successes' && <><label className="field"><span>Opponent cancellation enabled</span><input aria-label="Opponent cancellation enabled" type="checkbox" checked={Boolean(value.cancellation)} onChange={event => onChange({ cancellation: event.target.checked ? { face: 1, count: 1 } : undefined })} /></label>{value.cancellation && <div className="field-grid"><NumberField label="Opponent cancellation face" value={value.cancellation.face} min={-1000000} max={1000000} step={0.1} onChange={face => onChange({ cancellation: { ...value.cancellation!, face } })} /><NumberField label="Opponent cancellation count" value={value.cancellation.count} min={1} max={20} onChange={count => onChange({ cancellation: { ...value.cancellation!, count } })} /></div>}</>}
  </>;
}

function FaceEffectEditor({ label, value, onChange }: { label: string; value: FaceEffect; onChange: (value: FaceEffect) => void }) {
  return <div className="field-grid"><label className="field"><span>{label} operator</span><select aria-label={`${label} operator`} value={value.op} onChange={event => onChange({ ...value, op: event.target.value as Comparison })}>{OPS.map(op => <option key={op} value={op}>{op}</option>)}</select></label><NumberField label={`${label} value`} value={value.value} min={-1000000} max={1000000} onChange={next => onChange({ ...value, value: next })} /><NumberField label={`${label} limit`} value={value.limit} min={0} max={10} onChange={limit => onChange({ ...value, limit })} /></div>;
}

function SandboxEditor({ sandboxState, actorStatNames, targetStatNames, onChange }: { sandboxState: SandboxState; actorStatNames: Array<{ id: string; name: string; value: number }>; targetStatNames: Array<{ id: string; name: string; value: number }>; onChange: (state: SandboxState) => void }) {
  return <div className="field-grid"><SandboxSide label="Actor" values={sandboxState.actor} statNames={actorStatNames} onChange={actor => onChange({ ...sandboxState, actor })} /><SandboxSide label="Target" values={sandboxState.target} statNames={targetStatNames} onChange={target => onChange({ ...sandboxState, target })} /></div>;
}
function SandboxSide({ label, values, statNames, onChange }: { label: string; values: Record<string, number>; statNames: Array<{ id: string; name: string; value: number }>; onChange: (values: Record<string, number>) => void }) {
  return <section className="mechanic-result"><div className="section-label">{label.toUpperCase()} VALUES</div>{statNames.map(stat => <NumberField key={stat.id} label={`${label} ${stat.name}`} value={values[stat.id] ?? stat.value} min={-1000000} max={1000000} onChange={value => onChange({ ...values, [stat.id]: value })} />)}</section>;
}
