import { ArrowDown, ArrowUp, Copy, Trash2 } from 'lucide-react';
import { useRef, useState } from 'react';
import { uid } from '../../domain/model';
import type { MarkerDefaults, WinConditionPreset } from '../../simulation/simulateV2/skirmishTypes';
import { starterWinConditions } from '../../simulation/simulateV2/winConditions';
import { matchesPreset } from '../../state/skirmishSetup';
import { Back, EditorActions, useEditorGuard } from './RulesetEditor';
import NumberField from './NumberField';
import { useRulesets } from './RulesetsProvider';

const activation = { alternating: 'Alternating', igougo: 'IGOUGO', initiative: 'Initiative Roll' };
const budget = { move_plus_action: 'Move + Action', two_ap: '2 AP', one_action: '1 Action' };
const triggers = { hold_uncontested: 'Hold uncontested', outnumber: 'Outnumber', interact: 'Interact', first_touch: 'First touch' };
const ties = { surviving_units: 'Surviving units', surviving_hp: 'Surviving HP', total_damage: 'Total damage', draw: 'Draw' };
const toggles = {
  allowDuplicateActions: 'Duplicate actions', meleeLocksMovement: 'Melee locks movement', wipeoutEndsMatch: 'Wipeout ends match',
};

function choices(labels: Record<string, string>) {
  return Object.entries(labels).map(([value, label]) => <option key={value} value={value}>{label}</option>);
}

function MarkerFields({ label, rule, change }: {
  label: string; rule: MarkerDefaults; change: (rule: MarkerDefaults) => void;
}) {
  return <section className="sim-card" aria-label={'Default ' + label}>
    <h4>Default {label}</h4>
    <div className="sim-fields">
      <label>Trigger<select aria-label={label + ' trigger'} value={rule.trigger}
        onChange={e => change({ ...rule, trigger: e.target.value as MarkerDefaults['trigger'] })}>{choices(triggers)}</select></label>
      <NumberField label={label + ' VP'} min={0} value={rule.vp} onChange={vp => change({ ...rule, vp })}/>
      <label>Timing<select aria-label={label + ' timing'} value={rule.timing}
        onChange={e => change({ ...rule, timing: e.target.value as MarkerDefaults['timing'] })}>
        <option value="each_round">Each round</option><option value="once">Once</option>
      </select></label>
      <NumberField label={label + ' range (inches)'} min={0} step="any" value={rule.rangeInches}
        onChange={rangeInches => change({ ...rule, rangeInches })}/>
    </div>
  </section>;
}

export default function WinConditionsTab() {
  const { mode, skirmishSetup, applyWinConditionPreset, active: { winConditions }, saveWinCondition, deleteWinCondition, duplicateWinCondition } = useRulesets();
  const [draft, set] = useState<WinConditionPreset>();
  const create = useRef<HTMLButtonElement>(null);
  const edit = useRef<HTMLButtonElement>(null);
  const [returnTo, setReturnTo] = useState<string>();
  function close() {
    setReturnTo(draft?.id);
    set(undefined);
    requestAnimationFrame(() => (edit.current ?? create.current)?.focus());
  }
  const guard = useEditorGuard(draft, winConditions.find(p => p.id === draft?.id));
  const list = <div className="sim-list">
    <h3>Full Skirmish presets</h3>
    <button ref={create} className="sim-action sim-new" onClick={() => guard(() => set({ ...starterWinConditions()[0], name: '', id: uid() }))}>
      + New Preset
    </button>
    {winConditions.map(p => <section key={p.id} className="sim-card sk-preset" aria-label={p.name}>
      <div className="sim-row">
        <div className="sim-description">
          <strong title={p.name}>{p.name}</strong>
          <small>{activation[p.activation]} · {p.rounds} {p.rounds === 1 ? 'round' : 'rounds'}</small>
        </div>
        {!draft && mode === 'full_skirmish' && (skirmishSetup.winConditionPresetId === p.id && matchesPreset(skirmishSetup, p)
          ? <span className="sim-tag">Active</span>
          : <button aria-label={'Use ' + p.name} onClick={() => applyWinConditionPreset(p.id)}>Use</button>)}
        <button ref={p.id === returnTo ? edit : undefined} aria-label={'Edit ' + p.name} onClick={() => guard(() => set(p))}>Edit</button>
        {!draft && <><button aria-label={'Duplicate ' + p.name} onClick={() => set(duplicateWinCondition(p.id))}><Copy size={16}/></button>
        <button aria-label={'Delete ' + p.name} onClick={() => {
          deleteWinCondition(p.id);
          create.current?.focus();
        }}><Trash2 size={16}/></button></>}
      </div>
      <p>{budget[p.actionBudget]} · {p.killVp} VP per kill{p.wipeoutEndsMatch && ' · Wipeout ends match'}</p>
    </section>)}
    {!winConditions.length && <p>Create a preset to define how teams score and win.</p>}
  </div>;
  if (!draft) return list;
  const { tieBreakers } = draft;
  function reorder(index: number, direction: number, button: HTMLButtonElement) {
    const next = [...tieBreakers];
    const dest = index + direction;
    [next[index], next[dest]] = [next[dest], next[index]];
    set({ ...draft!, tieBreakers: next });
    // Moving the row can drop focus, and at either end the pressed arrow becomes disabled.
    requestAnimationFrame(() => {
      const target = button.disabled ? button.parentElement?.querySelector('button:enabled') : button;
      if (target instanceof HTMLButtonElement) target.focus();
    });
  }
  return <>{list}<form className="sim-editor sk-preset-form" aria-label="Win condition preset" onSubmit={e => {
    e.preventDefault();
    saveWinCondition(draft);
    close();
  }}>
    <Back cancel={close}/>
    <h3>Full Skirmish preset</h3>
    <label>Preset name<input autoFocus required pattern=".*\S.*" value={draft.name} onChange={e => set({ ...draft, name: e.target.value })}/></label>
    <div className="sim-fields">
      <label>Activation<select value={draft.activation}
        onChange={e => set({ ...draft, activation: e.target.value as WinConditionPreset['activation'] })}>{choices(activation)}</select></label>
      <NumberField label="Rounds" min={1} max={12} value={draft.rounds} onChange={rounds => set({ ...draft, rounds })}/>
      <label>Action budget<select value={draft.actionBudget}
        onChange={e => set({ ...draft, actionBudget: e.target.value as WinConditionPreset['actionBudget'] })}>{choices(budget)}</select></label>
      <NumberField label="Kill VP" min={0} max={10} value={draft.killVp} onChange={killVp => set({ ...draft, killVp })}/>
    </div>
    {(Object.keys(toggles) as (keyof typeof toggles)[]).map(key =>
      <button key={key} type="button" className="sim-core" aria-pressed={draft[key]}
        onClick={() => set({ ...draft, [key]: !draft[key] })}>{toggles[key]}</button>)}
    <section className="sim-card" aria-label="Tie-breaker order">
      <h4>Tie-breaker order</h4>
      <p>Check in order until a winner is found or Draw is reached.</p>
      {tieBreakers.map((tie, i) => <div className="sim-row" key={tie}>
        <div className="sim-description">{i + 1}. {ties[tie]}</div>
        <button type="button" disabled={!i} aria-label={'Move ' + ties[tie] + ' up'} onClick={e => reorder(i, -1, e.currentTarget)}><ArrowUp size={16}/></button>
        <button type="button" disabled={i === tieBreakers.length - 1} aria-label={'Move ' + ties[tie] + ' down'} onClick={e => reorder(i, 1, e.currentTarget)}><ArrowDown size={16}/></button>
      </div>)}
    </section>
    <p>Set VP to 0 to disable scoring for a marker type.</p>
    <MarkerFields label="Objective" rule={draft.defaultObjective} change={defaultObjective => set({ ...draft, defaultObjective })}/>
    <MarkerFields label="Terminal" rule={draft.defaultTerminal} change={defaultTerminal => set({ ...draft, defaultTerminal })}/>
    <EditorActions cancel={close}><button className="sim-primary">Save preset</button></EditorActions>
  </form></>;
}
