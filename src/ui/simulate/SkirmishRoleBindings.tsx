import type { RoleBindings } from '../../simulation/simulateV2/skirmishTypes';
import { useRulesets, useRulesetsDrawer } from './RulesetsProvider';
import { diceSummary } from './summaries';

const labels = {
  rangedAttack: 'Ranged Attack', damage: 'Damage / Wound', meleeAttack: 'Melee Attack',
  defence: 'Defence / Save', interact: 'Interact / Hack', morale: 'Morale', reaction: 'Reactions',
};

export default function SkirmishRoleBindings() {
  const { active, rulesets, switchRuleset, skirmishSetup: { roleBindings }, updateSkirmishSetup } = useRulesets();
  const { open } = useRulesetsDrawer();
  const unused = active.mechanics.filter(m => !Object.values(roleBindings).includes(m.id)).length;
  return <section className="sk-roles">
    <div className="sim-line"><h2>3 · Ruleset &amp; Mechanics</h2>{unused > 0 && <small>{unused} unused</small>}</div>
    <div className="sim-line">
      <select aria-label="Ruleset" value={active.id} onChange={e => switchRuleset(e.target.value)}>
        {rulesets.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
      </select>
      <button onClick={() => open('mechanics', active.id)}>Edit Ruleset</button>
    </div>
    {(Object.keys(labels) as (keyof RoleBindings)[]).map(role => <label key={role}>{labels[role]}
      <select value={roleBindings[role] ?? ''} onChange={e => updateSkirmishSetup({
        roleBindings: { ...roleBindings, [role]: e.target.value || null },
      })}>
        <option value="">None</option>
        {active.mechanics.map(m => <option key={m.id} value={m.id}>{m.name} · {diceSummary(m).replace(' sum', '')}</option>)}
      </select>
    </label>)}
    {!roleBindings.rangedAttack && !roleBindings.meleeAttack && <p role="alert">Bind a ranged or melee attack mechanic.</p>}
  </section>;
}
