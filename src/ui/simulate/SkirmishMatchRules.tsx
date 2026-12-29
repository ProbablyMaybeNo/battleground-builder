import { useState } from 'react';
import { emptyBoard, uid, type Board } from '../../domain/model';
import type { ObjectiveRule, TerrainTagMap } from '../../simulation/simulateV2/skirmishTypes';
import { starterWinConditions } from '../../simulation/simulateV2/winConditions';
import { activePreset, battleRules, markerDefaults, matchesPreset } from '../../state/skirmishSetup';
import { useRulesets } from './RulesetsProvider';
import { Choice, Stepper, Toggle } from './SkirmishFields';
import { SummaryRow, type DrawerControls } from './SubDrawer';

const activationLabels = { alternating: 'Alternating', igougo: 'IGOUGO', initiative: 'Initiative Roll' };
const budgets = { move_plus_action: 'Move + Action', two_ap: '2 AP', one_action: '1 Action' };
const triggers = { hold_uncontested: 'Hold uncontested', outnumber: 'Outnumber', interact: 'Perform action / hack', first_touch: 'First to touch' };
const shortTrigger = { hold_uncontested: 'Hold', outnumber: 'Outnumber', interact: 'Hack', first_touch: 'Touch' };
const terrain = { blockingTags: 'Blocking', coverTags: 'Cover', difficultTags: 'Difficult' };

export default function SkirmishMatchRules({ drawer }: { drawer: DrawerControls }) {
  const { skirmishSetup: s } = useRulesets();
  const { objectives, rounds } = s;
  return <section className="sk-rules">
    <h2>5 · Match Rules</h2>
    <SummaryRow id="turn" drawer={drawer}>
      Turn &amp; Actions
      <small>{activationLabels[s.activation]} · {rounds} {rounds === 1 ? 'Round' : 'Rounds'} · {budgets[s.actionBudget]}</small>
    </SummaryRow>
    <SummaryRow id="objectives" drawer={drawer}>
      Objectives &amp; VP
      <small>{objectives.length} {objectives.length === 1 ? 'marker' : 'markers'}
        {!!objectives.length && ' · ' + objectives.map(o => o.label).join(', ')}</small>
      {!!objectives.length && <span className="sk-chips">{objectives.slice(0, 3).map(o =>
        <span key={o.markerId}>{o.label} +{o.vp} {shortTrigger[o.trigger]}</span>)}</span>}
    </SummaryRow>
    <SummaryRow id="win" drawer={drawer}>
      Win &amp; Fairness
      <small>Most VP{s.wipeoutEndsMatch && ' · Wipeout wins'}{s.killVp > 0 && ' · +' + s.killVp + ' per kill'}</small>
    </SummaryRow>
  </section>;
}

export function TurnActions() {
  const { skirmishSetup: s, updateSkirmishSetup: update } = useRulesets();
  return <>
    <Choice label="Activation" value={s.activation} options={activationLabels} change={activation => update({ activation })}/>
    <Stepper label="Rounds" min={1} max={12} value={s.rounds} change={rounds => update({ rounds })}/>
    <Choice label="Action Budget" value={s.actionBudget} options={budgets} change={actionBudget => update({ actionBudget })}/>
    <Toggle label="Allow duplicate actions" value={s.allowDuplicateActions} change={allowDuplicateActions => update({ allowDuplicateActions })}/>
    <Toggle label="Melee locks movement" value={s.meleeLocksMovement} change={meleeLocksMovement => update({ meleeLocksMovement })}/>
    <details>
      <summary>Advanced</summary>
      <div className="sk-fields">
        <Choice label="First Turn" value={s.firstTurn} change={firstTurn => update({ firstTurn })}
          options={{ random: 'Random 50/50', team_a: 'Team A', team_b: 'Team B' }}/>
        <Toggle label="Reroll initiative each round" value={s.rerollInitiativeEachRound}
          change={rerollInitiativeEachRound => update({ rerollInitiativeEachRound })}/>
        <Choice label="Uneven Activations" value={s.unevenActivations} change={unevenActivations => update({ unevenActivations })}
          options={{ finish_remaining: 'Finish remaining', pass_token: 'Pass token' }}/>
        <h3>Terrain Mapping</h3>
        <p>Separate tags with commas.</p>
        {(Object.keys(terrain) as (keyof TerrainTagMap)[]).map(key =>
          <label key={key}>{terrain[key]}<input defaultValue={s.terrainTags[key].join(', ')} onChange={e => update({
            terrainTags: { ...s.terrainTags, [key]: e.target.value.split(',').map(t => t.trim()).filter(Boolean) },
          })}/></label>)}
      </div>
    </details>
  </>;
}

export function ObjectiveRules({ selected, select }: { selected?: string; select: (id: string) => void }) {
  const { active, skirmishSetup: { objectives, roleBindings }, updateSkirmishSetup } = useRulesets();
  function apply(kind: ObjectiveRule['kind']) {
    const source = objectives.find(o => o.kind === kind && o.markerId === selected) ?? objectives.find(o => o.kind === kind);
    if (source) updateSkirmishSetup({ objectives: objectives.map(o => o.kind === kind ? { ...o, ...markerDefaults(source) } : o) });
  }
  if (!objectives.length) return <p>Choose a board with objectives or terminals to set marker rules.</p>;
  const multipleObjectives = objectives.filter(o => o.kind === 'objective').length >= 2;
  const multipleTerminals = objectives.filter(o => o.kind === 'terminal').length >= 2;
  return <>
    {(multipleObjectives || multipleTerminals) && <div className="sk-tools">
      {multipleObjectives && <button onClick={() => apply('objective')}>Apply to all Objectives</button>}
      {multipleTerminals && <button onClick={() => apply('terminal')}>Apply to all Terminals</button>}
    </div>}
    <p>Set VP to 0 to make a marker inactive.</p>
    {objectives.map(o => {
      function patch(change: Partial<ObjectiveRule>) {
        updateSkirmishSetup({ objectives: objectives.map(item => item === o ? { ...o, ...change } : item) });
      }
      const roll = o.interactMechanicId === undefined ? roleBindings.interact : o.interactMechanicId;
      return <section className="sk-card sk-fields" key={o.markerId} aria-label={o.label} tabIndex={-1}
        data-marker-id={o.markerId} data-selected={o.markerId === selected} onFocus={() => select(o.markerId)}>
        <h3>{o.label} · {o.kind === 'objective' ? 'Objective' : 'Terminal'}{!o.vp && ' · Inactive'}</h3>
        <Choice label="Trigger" value={o.trigger} options={triggers} change={trigger => patch({ trigger })}/>
        {o.trigger === 'interact' && <label>Roll<select value={roll ?? ''}
          onChange={e => patch({ interactMechanicId: e.target.value || null })}>
          <option value="">Auto-succeed</option>
          {active.mechanics.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
        </select></label>}
        <Stepper label="VP" min={0} max={10} value={o.vp} change={vp => patch({ vp })}/>
        <Choice label="Timing" value={o.timing} options={{ each_round: 'Each round', once: 'Once' }} change={timing => patch({ timing })}/>
        <Stepper label="Range (inches)" min={1} max={12} value={o.rangeInches} change={rangeInches => patch({ rangeInches })}/>
      </section>;
    })}
  </>;
}

export function WinFairness({ board }: { board?: Board }) {
  const { active, skirmishSetup: s, updateSkirmishSetup: update, applyWinConditionPreset, saveWinCondition } = useRulesets();
  const [name, setName] = useState('');
  const fallback = 'Skirmish ' + (active.winConditions.length + 1);
  const source = activePreset(active, s);
  const modified = source && !matchesPreset(s, source);
  function save() {
    const preset = source ?? starterWinConditions()[0];
    const id = uid();
    saveWinCondition({ id, name: name.trim() || fallback, ...battleRules(s),
      defaultObjective: markerDefaults(s.objectives.find(o => o.kind === 'objective') ?? preset.defaultObjective),
      defaultTerminal: markerDefaults(s.objectives.find(o => o.kind === 'terminal') ?? preset.defaultTerminal),
    });
    update({ winConditionPresetId: id });
    setName('');
  }
  return <>
    <label>Preset<select value={modified ? '' : s.winConditionPresetId ?? ''} onChange={e => applyWinConditionPreset(e.target.value, board ?? emptyBoard())}>
      <option disabled value="">{modified ? source.name + ' (modified)' : 'Choose a preset'}</option>
      {active.winConditions.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
    </select></label>
    <p>Saving uses the first objective and terminal as defaults.</p>
    <label>Preset name<input value={name} placeholder={fallback} onChange={e => setName(e.target.value)}/></label>
    <button onClick={save}>Save as preset</button>
    <h3>Scoring</h3>
    <Toggle label="Team wipeout ends match" value={s.wipeoutEndsMatch} change={wipeoutEndsMatch => update({ wipeoutEndsMatch })}/>
    <Stepper label="Kill VP" min={0} max={5} value={s.killVp} change={killVp => update({ killVp })}/>
    <Choice label="Tie-breaker" value={s.tieBreakers[0] ?? 'draw'}
      options={{ surviving_units: 'Surviving units', surviving_hp: 'Surviving HP', total_damage: 'Total damage', draw: 'Draw' }}
      change={first => update({ tieBreakers: [first, ...s.tieBreakers.filter(t => t !== first)] })}/>
    <h3>Batch Fairness</h3>
    <Toggle label="Auto-swap sides & first turn 50/50" value={s.autoSwapSides} change={autoSwapSides => update({ autoSwapSides })}/>
    <label>Seed<input type="number" defaultValue={s.seed} onChange={e => {
      if (Number.isFinite(e.target.valueAsNumber)) update({ seed: e.target.valueAsNumber });
    }} onBlur={e => { e.target.value = String(s.seed); }}/></label>
  </>;
}
