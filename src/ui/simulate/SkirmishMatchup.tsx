import { uid } from '../../domain/model';
import type { TeamSetup } from '../../simulation/simulateV2/skirmishTypes';
import { useRulesets, useRulesetsDrawer } from './RulesetsProvider';
import { Choice, Stepper } from './SkirmishFields';
import { SummaryRow, type DrawerControls } from './SubDrawer';

export default function SkirmishMatchup({ drawer }: { drawer: DrawerControls }) {
  const { active, skirmishSetup: { teams }, updateSkirmishSetup } = useRulesets();
  const [a, b] = teams;
  const spawn = ({ spawnEdge, spawnDepthInches }: TeamSetup) => ({ spawnEdge, spawnDepthInches });
  return <section className="sk-matchup">
    <h2>4 · Matchup</h2>
    {teams.map(({ team, roster }) => {
      const names = roster.map(r => active.units.find(u => u.id === r.unitTemplateId)?.name).join(', ');
      const count = roster.reduce((sum, r) => sum + r.count, 0);
      return <SummaryRow key={team} team={team} drawer={drawer} id={team === 'A' ? 'team-a' : 'team-b'}>
        <strong>Team {team}</strong> · <span title={names}>{names || 'No units'}</span> ({count})
      </SummaryRow>;
    })}
    <div className="sk-tools">
      <button onClick={() => updateSkirmishSetup({ teams: [a, { ...b, roster: a.roster, aiPosture: a.aiPosture }] })}>Mirror A → B</button>
      <button onClick={() => updateSkirmishSetup({ teams: [{ ...a, ...spawn(b) }, { ...b, ...spawn(a) }] })}>Swap Spawns</button>
    </div>
  </section>;
}

export function TeamRoster({ index, hasZone }: { index: 0 | 1; hasZone: boolean }) {
  const { active, skirmishSetup: { teams }, updateSkirmishSetup, saveUnit } = useRulesets();
  const { open } = useRulesetsDrawer();
  const team = teams[index];
  function update(patch: Partial<TeamSetup>) {
    const next: typeof teams = [...teams];
    next[index] = { ...team, ...patch };
    updateSkirmishSetup({ teams: next });
  }
  function setCount(unitTemplateId: string, count: number) {
    // Changing a count must not reorder the other profiles in the deployment.
    const roster = [...team.roster];
    const slot = roster.findIndex(r => r.unitTemplateId === unitTemplateId);
    if (slot < 0) roster.push({ unitTemplateId, count });
    else roster[slot] = { unitTemplateId, count };
    update({ roster: roster.filter(r => r.count > 0) });
  }
  return <>
    <h3>Units</h3>
    {active.units.map(u => <Stepper key={u.id} label={u.name} min={0} max={20}
      value={team.roster.find(r => r.unitTemplateId === u.id)?.count ?? 0} change={count => setCount(u.id, count)}/>)}
    {!active.units.length && <>
      <p>No unit templates in this ruleset.</p>
      <button onClick={() => open('units', active.id)}>+ Open Units &amp; Gear</button>
      <button onClick={() => {
        const id = uid();
        saveUnit({ id, name: 'Generic Fighter', team: team.team, count: 3, moveInches: 6, rangeInches: 12, hp: 3 });
        setCount(id, 3);
      }}>Seed 3× Generic Fighter</button>
    </>}
    <h3>Deployment</h3>
    {hasZone && <p>This board’s deployment zone takes priority over edge and depth.</p>}
    <Choice label="Spawn Edge" value={team.spawnEdge} change={spawnEdge => update({ spawnEdge })}
      options={{ auto: 'Auto', west: 'West', east: 'East', north: 'North', south: 'South' }}/>
    <Stepper label="Spawn Depth (inches)" min={2} max={18} value={team.spawnDepthInches}
      change={spawnDepthInches => update({ spawnDepthInches })}/>
    <Choice label="AI Posture" value={team.aiPosture} change={aiPosture => update({ aiPosture })}
      options={{ balanced: 'Balanced', objective_first: 'Objective-First', aggressive: 'Aggressive', defensive: 'Defensive' }}/>
  </>;
}
