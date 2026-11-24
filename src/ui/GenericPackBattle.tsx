import { useState } from 'react';
import { defaultBattleRules } from '../simulation/battleRuntime';
import { defaultMilestoneConfiguration } from '../simulation/milestoneDefinitions';
import type { RulesPack } from '../simulation/rulesPacks';
import { setupFromTeams, type BattleSetup } from '../simulation/deployment';
import type { Mechanic } from '../simulation/mechanics';
import { useBattle } from '../state/battle';
import { useCombat } from '../state/combat';
import { useEditor } from '../state/editor';
import { Action, NumberField } from './Controls';
import FormError from './FormError';

export function GenericPackBattle({ releases }: {releases: RulesPack[]}) {
  const [revision, setRevision] = useState<number>();
  const [teams, setTeams] = useState<string[] | null>(null);
  const [error, setError] = useState('');
  const pack = releases.find(item => item.revision === revision) ?? releases[0];
  const library = pack.library!;
  const picked = teams ?? library.teams.slice(0, 2).map(team => team.id);
  return <details><summary>{pack.name} · Battle setup</summary>
    <label className="field"><span>Rules revision</span><select value={pack.revision} onChange={event => { setRevision(Number(event.target.value)); setTeams(null); }}>{releases.map(item => <option key={item.revision}>{item.revision}</option>)}</select></label>
    {library.teams.map(team => <label className="property-line" key={team.id}><span>{team.name}</span><input type="checkbox" checked={picked.includes(team.id)} onChange={event => setTeams(event.target.checked ? [...picked, team.id] : picked.filter(id => id !== team.id))}/></label>)}
    {!library.teams.length && <p className="hint">Include teams and unit profiles in this system’s library to deploy it.</p>}
    <Action disabled={!picked.length} onClick={() => {
      try {
        const setup = setupFromTeams(useEditor.getState().board, library, picked);
        setup.rulesPack = {id:pack.id, revision:pack.revision, sourceHash:pack.sourceHash};
        useBattle.getState().resume(setup);
        if (!useBattle.getState().active) throw Error(useBattle.getState().message);
        setError('');
      } catch (reason) { setError((reason as Error).message); }
    }}>Deploy {pack.name} teams</Action>
    <FormError message={error}/>
  </details>;
}

export function StartPackBattle({ pack, setup, ready }: {pack: RulesPack; setup: BattleSetup; ready: boolean}) {
  const [seed, setSeed] = useState(42);
  const message = useCombat(state => state.message);
  return <section className="mechanic-result"><h3>{pack.name} · Revision {pack.revision}</h3>
    <NumberField label="Dice seed" value={seed} min={0} max={4294967295} onChange={setSeed}/>
    <Action disabled={!ready} onClick={() => {
      const rules = defaultBattleRules(setup);
      const definition = pack.definition!;
      const check = (id: string, fallback: Mechanic) => definition.mechanics.find(entry => entry.id === id)?.value as Mechanic | undefined ?? fallback;
      rules.attack = check('attack', rules.attack); rules.hacking = check('hacking', rules.hacking);
      if (pack.configuration) rules.milestone = pack.configuration;
      else {
        const defaults = defaultMilestoneConfiguration(setup, rules.attack, rules.hacking);
        rules.milestone = { ...defaults, id: `${pack.id}-battle`, name: pack.name, revision: pack.revision, system: definition,
          sequences: [], pools: [], recovery: [], equipment: [], interrupts: [], areas: {}, movement: [], forcedMovement: [], actionSharedCosts: {} };
      }
      rules.phase2 = rules.milestone.phase2;
      useCombat.getState().start(rules, seed);
    }}>Start {pack.name} battle</Action>
    <FormError message={message}/>
  </section>;
}
