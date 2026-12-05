/** Library → Game system: the rules every new battle starts from, hosting the editors that used to sit in Battle. */
import { useState } from 'react';
import ActionEconomyEditor from '../ActionEconomyEditor';
import InitiativeEditor from '../InitiativeEditor';
import MilestoneAuthoring from '../MilestoneAuthoring';
import ReactionEditor from '../ReactionEditor';
import RecoveryEditor from '../RecoveryEditor';
import ResourceEditor from '../ResourceEditor';
import { PackInstaller, RulesPackSections } from '../RulesPackSections';
import { Button, InlineMessage, Switch } from '../components';
import { defaultBattleRules } from '../../simulation/battleRuntime';
import type { BattleRules } from '../../simulation/battleRuntimeTypes';
import type { ContentDocument } from '../../simulation/content';
import { applyGameSystem, changedRules, defaultPackage, readGameSystem, writeGameSystem, type GameSystem } from '../../simulation/gameSystem';
import { parseMilestoneConfiguration, type MilestoneConfiguration } from '../../simulation/milestoneDefinitions';
import { useEditor } from '../../state/editor';
import { NumberInput, Section, SelectInput } from './fields';
import { stripPaths } from './validation';

const NUMBER_RULES = [
  ['moveAllowance', 'Move allowance', 1000], ['rangedRange', 'Ranged range', 1000], ['meleeRange', 'Melee range', 100], ['interactionRange', 'Interaction range', 1000],
  ['damage', 'Damage', 1000], ['dangerousDamage', 'Dangerous terrain damage', 1000], ['penetration', 'Penetration', 1000], ['roundLimit', 'Round limit', 1000],
] as const;

function legacyPackage(): MilestoneConfiguration | null {
  try { const raw = localStorage.getItem('nexus.manual-mechanics.v1'); return raw ? parseMilestoneConfiguration(raw) : null; } catch { return null; }
}

export default function GameSystemPage({ content, advanced, onAdvanced }: { content: ContentDocument; advanced: boolean; onAdvanced: (value: boolean) => void }) {
  const board = useEditor(state => state.board);
  const [system, setSystem] = useState<GameSystem>(readGameSystem);
  const [authoring, setAuthoring] = useState(false);
  const [saved, setSaved] = useState('');
  const [error, setError] = useState('');
  const base = defaultBattleRules({ schema: 'nexus.battle_setup', version: 1, id: 'library.game-system', board, content, teamIds: [], units: [] });
  const rules = applyGameSystem(base, system, content);
  const stats = content.stats;
  let pack: MilestoneConfiguration | null = system.package ?? legacyPackage();
  let packProblem = '';
  if (!pack) { try { pack = defaultPackage(content, board); } catch (reason) { packProblem = stripPaths((reason as Error).message); } }

  const store = (next: GameSystem) => {
    try { writeGameSystem(next); setSystem(next); setSaved('Game system saved in this browser. New battles start with these rules.'); setError(''); }
    catch { setError('The game system could not be saved. Export a backup to keep your work.'); }
  };
  const save = (next: BattleRules) => store({ ...system, rules: changedRules(system.rules, rules, next) });
  const statSelect = (key: 'healthStatId' | 'armorStatId' | 'movementStatId', label: string, none: string) =>
    <SelectInput label={label} value={rules[key] ?? ''} onChange={value => save({ ...rules, [key]: value || (key === 'healthStatId' ? '' : null) })}>
      <option value="">{none}</option>{stats.map(stat => <option key={stat.id} value={stat.id}>{stat.name}</option>)}
    </SelectInput>;

  return <div className="lib-system">
    <p className="lib-help">These are the rules every new battle starts with. Choose the attack and hacking checks, objective and seed in Battle.</p>
    {saved && <InlineMessage tone="success" word="Saved">{saved}</InlineMessage>}
    {error && <InlineMessage tone="error">{error}</InlineMessage>}
    <Section title="Stat mapping">
      {!rules.healthStatId && <InlineMessage tone="warning">A battle needs a health stat. Create one in Stats, then choose it here.</InlineMessage>}
      <div className="lib-triple">
        {statSelect('healthStatId', 'Health stat', 'Choose health stat')}
        {statSelect('armorStatId', 'Armor stat', 'No armor stat')}
        {statSelect('movementStatId', 'Movement stat', 'No movement stat')}
      </div>
    </Section>
    <Section title="Turn structure">
      <SelectInput label="Turn structure" value={rules.turnMode ?? 'team'} onChange={value => save({ ...rules, turnMode: value as NonNullable<BattleRules['turnMode']> })}>
        <option value="team">Whole team</option><option value="alternating-unit">Alternating units</option><option value="alternating-squad">Alternating squads</option><option value="initiative-unit">Initiative units</option>
      </SelectInput>
      {rules.turnMode === 'initiative-unit' && <InitiativeEditor rules={rules} stats={stats} onSave={save} />}
    </Section>
    <Section title="Reactions, recovery and costs">
      <div className="lib-editors">
        <ReactionEditor rules={rules} onSave={save} />
        <RecoveryEditor rules={rules} stats={stats} onSave={save} />
        <ResourceEditor rules={rules} stats={stats} onSave={save} />
        <ActionEconomyEditor rules={rules} stats={stats} onSave={save} />
      </div>
    </Section>
    <Section title="Rules">
      <div className="lib-pair">{NUMBER_RULES.map(([key, label, max]) => <NumberInput key={key} label={label} value={rules[key] ?? 0} min={0} max={max} step={['damage', 'dangerousDamage', 'penetration', 'roundLimit'].includes(key) ? 1 : 0.25} onChange={value => { if (value >= 0 && value <= max) save({ ...rules, [key]: value }); }} />)}</div>
    </Section>
    <Section title="Actions & effects">
      <dl className="lib-properties"><div><dt>Package</dt><dd>{pack?.name ?? 'Not available'}</dd></div><div><dt>Definitions</dt><dd>{pack ? `${pack.system.actions.length} actions / ${pack.system.statuses.length} statuses` : '—'}</dd></div></dl>
      {packProblem && <InlineMessage tone="warning">{packProblem}</InlineMessage>}
      <Button disabled={!pack} onClick={() => setAuthoring(true)}>Author actions, effects and advanced rules</Button>
      {authoring && pack && <MilestoneAuthoring value={pack} onChange={next => store({ ...system, package: next })} onClose={() => setAuthoring(false)} />}
    </Section>
    <Section title="Rules packs">
      <PackInstaller />
      <RulesPackSections area="library" />
    </Section>
    <Section title="Advanced">
      <Switch label="Advanced" checked={advanced} onChange={onAdvanced} />
      {advanced && <label className="lib-textarea"><span>Raw data (JSON)</span><textarea aria-label="Raw data (JSON)" readOnly rows={12} value={JSON.stringify({ rules: system.rules, package: pack }, null, 2)} /></label>}
    </Section>
  </div>;
}
