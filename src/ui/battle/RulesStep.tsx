import { BookOpen } from 'lucide-react';
import type { OverrideKey } from '../../simulation/battleSetupFlow';
import type { BattleRules } from '../../simulation/battleRuntimeTypes';
import type { BattleSetup } from '../../simulation/deployment';
import { CHECK_NAMES } from '../../simulation/mechanicInsight';
import { useBattleDraft } from '../../state/battleDraft';
import { useBattleChecks } from '../../state/battleChecks';
import { useBattleAdvanced } from '../../state/battleLayout';
import { useEditor } from '../../state/editor';
import { useLibraryNav } from '../../state/libraryNav';
import { Button, InlineMessage, Switch } from '../components';
import { NumberInput, SelectInput } from '../library/fields';
import SpatialPanel from '../SpatialPanel';
import type { SetupRules } from './useSetupRules';

export const openGameSystem = () => { useLibraryNav.getState().show('game-system'); useEditor.getState().setWorkspace('simulate'); };

export const TURN_NAMES: Record<NonNullable<BattleRules['turnMode']>, string> = { team: 'Whole team', 'alternating-unit': 'Alternating units', 'alternating-squad': 'Alternating squads', 'initiative-unit': 'Initiative units' };

type NumberRule = { key: OverrideKey; label: string; min: number; max: number; whole?: boolean };
const NUMBERS: NumberRule[] = [
  { key: 'actionsPerUnit', label: 'Actions per unit', min: 1, max: 100, whole: true },
  { key: 'moveAllowance', label: 'Move allowance', min: 0, max: 1000 },
  { key: 'rangedRange', label: 'Ranged range', min: 0, max: 1000 },
  { key: 'meleeRange', label: 'Melee range', min: 0, max: 100 },
  { key: 'interactionRange', label: 'Interaction range', min: 0, max: 1000 },
  { key: 'damage', label: 'Damage', min: 0, max: 1000, whole: true },
  { key: 'dangerousDamage', label: 'Dangerous terrain damage', min: 0, max: 1000, whole: true },
  { key: 'penetration', label: 'Penetration', min: 0, max: 1000, whole: true },
];
const ROUND_LIMIT: NumberRule = { key: 'roundLimit', label: 'Round limit', min: 0, max: 1000, whole: true };

export default function RulesStep({ setup, state }: { setup: BattleSetup; state: SetupRules }) {
  const advanced = useBattleAdvanced(s => s.advanced);
  const overrides = state.choices.overrides;
  const override = useBattleDraft.getState().override;
  const { rules, inherited, system } = state;
  const stats = setup.content.stats;

  const row = (key: OverrideKey, label: string, shown: string, fallback: unknown, input: () => React.ReactNode) => {
    const on = overrides[key] !== undefined;
    return <div className="rule-row" key={key} data-override={on || undefined}>
      <div className="rule-value">{on ? input() : <><span>{label}</span><b>{shown}</b></>}<small>{on ? <em className="rule-badge">Override</em> : 'from game system'}</small></div>
      <button type="button" className="rule-toggle" aria-pressed={on} aria-label={`Override ${label} for this battle`} title="Override for this battle" onClick={() => override(key, on ? undefined : fallback as never)}>{on ? 'Reset' : 'Override'}</button>
    </div>;
  };
  const number = ({ key, label, min, max, whole }: NumberRule) => {
    const value = (rules[key] as number | undefined) ?? 0;
    return row(key, label, key === 'roundLimit' && !value ? 'No limit' : String(value), (inherited[key] as number | undefined) ?? 0, () =>
      <NumberInput label={label} value={value} min={min} max={max} step={whole ? 1 : 0.25} onChange={next => { if (Number.isFinite(next) && next >= min && next <= max && (!whole || Number.isInteger(next))) override(key, next as never); }} />);
  };
  const stat = (key: 'healthStatId' | 'armorStatId' | 'movementStatId' | 'initiativeStatId', label: string, none: string) => {
    const value = rules[key] ?? '';
    return row(key, label, stats.find(item => item.id === value)?.name ?? none, inherited[key] ?? (key === 'healthStatId' ? '' : null), () =>
      <SelectInput label={label} value={value} onChange={next => override(key, (next || (key === 'healthStatId' ? '' : null)) as never)}>
        <option value="">{none}</option>{stats.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
      </SelectInput>);
  };
  const turnMode = rules.turnMode ?? 'team';

  const checkSelect = (slot: 'attack' | 'hacking') => {
    const attack = slot === 'attack';
    return <SelectInput label={attack ? 'Attack mechanic' : 'Hacking mechanic'} value={attack ? state.choices.attackId : state.choices.hackId}
      onChange={value => { useBattleChecks.getState().clear(slot); useBattleDraft.getState().patch(attack ? { attackId: value } : { hackId: value }); }}>
      <option value="">{attack ? 'Use default attack' : 'Use default hack'}</option>
      {state.mechanics.map(mechanic => <option key={mechanic.id} value={mechanic.id}>{mechanic.name}</option>)}
    </SelectInput>;
  };

  const costs = Object.values(rules.resourceCosts ?? {}).flat().length;
  return <div className="setup-columns rules-columns">
    <section className="ui-panel ui-panel-main setup-panel" aria-label="Game system">
      <div className="setup-heading"><h3>Game system</h3><Button variant="tertiary" onClick={openGameSystem}><BookOpen size={16} aria-hidden="true" />Edit in Library</Button></div>
      {!rules.healthStatId && <InlineMessage tone="warning">Choose a health stat in Library → Game system before starting, or override it here.</InlineMessage>}
      {state.packageProblem && <InlineMessage tone="warning">{state.packageProblem}</InlineMessage>}
      <div className="rule-grid">
        {row('turnMode', 'Turn order', TURN_NAMES[turnMode], inherited.turnMode ?? 'team', () =>
          <SelectInput label="Turn order" value={turnMode} onChange={value => override('turnMode', value as NonNullable<BattleRules['turnMode']>)}>
            {Object.entries(TURN_NAMES).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </SelectInput>)}
        {turnMode === 'initiative-unit' && stat('initiativeStatId', 'Initiative stat', 'Choose initiative stat')}
        {stat('healthStatId', 'Health stat', 'Choose health stat')}
        {stat('armorStatId', 'Armor stat', 'No armor stat')}
        {stat('movementStatId', 'Movement stat', 'No movement stat')}
        {NUMBERS.map(number)}
      </div>
      <dl className="rule-summary">
        <div><dt>Reactions</dt><dd>{rules.reactions ? 'On' : 'Off'} · from game system</dd></div>
        <div><dt>Round recovery</dt><dd>{rules.resourceRecovery?.length ?? 0} rules · from game system</dd></div>
        <div><dt>Resource costs</dt><dd>{costs} costs · from game system</dd></div>
        <div><dt>Actions &amp; effects</dt><dd>{state.config?.name ?? system.package?.name ?? 'Starter package'} · from game system</dd></div>
      </dl>
    </section>
    <section className="ui-panel ui-panel-main setup-panel" aria-label="This battle only">
      <h3>This battle only</h3>
      {(['attack', 'hacking'] as const).map(slot => state.picked(slot) && <InlineMessage key={slot} word="Chosen">{CHECK_NAMES[slot]} chosen in Mechanics: {state.picked(slot)!.name}</InlineMessage>)}
      {checkSelect('attack')}
      {checkSelect('hacking')}
      <SelectInput label="Objective" value={rules.objectiveId ?? ''} onChange={value => useBattleDraft.getState().patch({ objectiveId: value || null })}>
        <option value="">No objective selected</option>
        {setup.board.markers.filter(marker => marker.type === 'objective').map(marker => <option key={marker.id} value={marker.id}>{marker.name}</option>)}
      </SelectInput>
      <div className="setup-pair">
        <NumberInput label="Points to win" value={rules.objectivePoints} min={1} max={1000} onChange={value => { if (Number.isInteger(value) && value >= 1 && value <= 1000) useBattleDraft.getState().patch({ objectivePoints: value }); }} />
        <NumberInput label="Seed" value={state.choices.seed} min={0} max={2147483647} help="Same seed, same dice." onChange={value => { if (Number.isInteger(value) && value >= 0 && value <= 2147483647) useBattleDraft.getState().patch({ seed: value }); }} />
      </div>
      {number(ROUND_LIMIT)}
      <Switch label="Advanced movement and terrain checks" checked={advanced} onChange={value => useBattleAdvanced.getState().setAdvanced(value)} />
      {advanced && <SpatialPanel />}
    </section>
  </div>;
}

export function PackRules({ setup, state }: { setup: BattleSetup; state: SetupRules }) {
  const advanced = useBattleAdvanced(s => s.advanced);
  const generic = state.pack && state.pack.runtime !== 'settlements';
  return <div className="setup-columns rules-columns">
    <section className="ui-panel ui-panel-main setup-panel" aria-label="This battle only">
      <h3>Rules for this battle</h3>
      <p className="setup-help">{state.pack ? `Rules come from ${state.pack.name}, revision ${state.pack.revision}.` : state.items[0].text}</p>
      {!state.pack && <Button variant="tertiary" onClick={openGameSystem}><BookOpen size={16} aria-hidden="true" />Open Library</Button>}
      {generic && <NumberInput label="Dice seed" value={state.choices.seed} min={0} max={4294967295} onChange={value => { if (Number.isInteger(value) && value >= 0 && value <= 4294967295) useBattleDraft.getState().patch({ seed: value }); }} />}
      <p className="setup-help">{setup.units.length} models · {setup.teamIds.length} teams</p>
      <Switch label="Advanced movement and terrain checks" checked={advanced} onChange={value => useBattleAdvanced.getState().setAdvanced(value)} />
      {advanced && <SpatialPanel />}
    </section>
  </div>;
}
