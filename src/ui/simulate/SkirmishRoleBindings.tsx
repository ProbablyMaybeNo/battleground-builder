import { useState } from 'react';
import type { RoleBindings } from '../../simulation/simulateV2/skirmishTypes';
import { autoBindRoles } from '../../simulation/simulateV2/winConditions';
import { useRulesets, useRulesetsDrawer } from './RulesetsProvider';
import { SummaryRow, type DrawerControls } from './SubDrawer';
import { diceSummary } from './summaries';

const labels = {
  rangedAttack: 'Ranged Attack', damage: 'Damage / Wound', meleeAttack: 'Melee Attack',
  defence: 'Defence / Save', interact: 'Interact / Hack', morale: 'Morale', reaction: 'Reactions',
};
type Role = keyof RoleBindings;
const roles = Object.keys(labels) as Role[];

export function MechanicPicker({ close }: { close: () => void }) {
  const { active, skirmishSetup: { roleBindings }, updateSkirmishSetup } = useRulesets();
  const { open } = useRulesetsDrawer();
  return <>
    {active.mechanics.map(m => {
      const bound = roles.find(role => roleBindings[role] === m.id);
      if (bound) return <button key={m.id} disabled>{m.name} · Added as {labels[bound]}</button>;
      const inferred = autoBindRoles([m]);
      const role = roles.find(r => r !== 'rangedAttack' && inferred[r]) ?? 'rangedAttack';
      const previous = active.mechanics.find(item => item.id === roleBindings[role]);
      return <button key={m.id} onClick={() => {
        updateSkirmishSetup({ roleBindings: { ...roleBindings, [role]: m.id } });
        close();
      }}>
        {m.name} · {labels[role]}{previous && ' (replaces ' + previous.name + ')'}
      </button>;
    })}
    <button onClick={() => open('new', active.id)}>+ New in Rulesets</button>
  </>;
}

export default function SkirmishRoleBindings({ drawer }: { drawer: DrawerControls }) {
  const { active, rulesets, switchRuleset, skirmishSetup: { roleBindings }, updateSkirmishSetup } = useRulesets();
  const { open } = useRulesetsDrawer();
  const [editing, setEditing] = useState<Role>();
  return <section className="sk-roles">
    <h2>3 · Add Mechanics</h2>
    <div className="sim-line">
      <select aria-label="Ruleset" value={active.id} onChange={e => switchRuleset(e.target.value)}>
        {rulesets.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
      </select>
      <button onClick={() => open('mechanics', active.id)}>Edit Ruleset</button>
    </div>
    {roles.map(role => {
      const mechanic = active.mechanics.find(m => m.id === roleBindings[role]);
      if (!mechanic) return null;
      const summary = mechanic.name + ' · ' + diceSummary(mechanic).replace(' sum', '');
      function change(next?: Role) {
        const bindings = { ...roleBindings, [role]: null };
        if (next) bindings[next] = roleBindings[role];
        updateSkirmishSetup({ roleBindings: bindings });
        setEditing(undefined);
        requestAnimationFrame(() => document.querySelector<HTMLButtonElement>(
          next ? '.sk-binding[data-role="' + next + '"] button' : '.sk-roles .sk-summary',
        )?.focus());
      }
      return <div className="sim-line sk-binding" data-role={role} key={role}>
        {editing === role ? <select autoFocus aria-label={'Role for ' + mechanic.name} value={role}
          onBlur={() => setEditing(undefined)} onKeyDown={e => { if (e.key === 'Escape') setEditing(undefined); }}
          onChange={e => change(e.target.value as Role)}>
          {roles.map(r => <option key={r} value={r} disabled={r !== role && !!roleBindings[r]}>{labels[r]}</option>)}
        </select> : <button title={labels[role] + ' · Change role'} onClick={() => setEditing(role)}>{summary}</button>}
        <button aria-label={'Remove ' + mechanic.name} onClick={() => change()}>×</button>
      </div>;
    })}
    <SummaryRow drawer={drawer} id="mechanics">+ Add Mechanic</SummaryRow>
    {!roleBindings.rangedAttack && !roleBindings.meleeAttack && <p role="alert">Bind a ranged or melee attack mechanic.</p>}
  </section>;
}
