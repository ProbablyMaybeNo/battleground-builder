import { Copy, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { uid } from '../../domain/model';
import type { UnitTemplate } from '../../simulation/simulateV2/types';
import { Back, EditorActions, useEditorGuard } from './RulesetEditor';
import NumberField from './NumberField';
import { useRulesets } from './RulesetsProvider';

export default function UnitsGearTab() {
  const { active, saveUnit, deleteUnit, duplicateUnit } = useRulesets();
  const [draft, set] = useState<UnitTemplate>();
  const guard = useEditorGuard(draft, active.units.find(u => u.id === draft?.id));
  const close = () => set(undefined);
  const models = active.units.reduce((total, unit) => total + unit.count, 0);
  return <>
    <div className="sim-list">
      <p>{active.units.length} unit {active.units.length === 1 ? 'template' : 'templates'} · {models} {models === 1 ? 'model' : 'models'}</p>
      {(['A', 'B'] as const).map(team => {
        const units = active.units.filter(u => u.team === team);
        let number = 1;
        return <section key={team} className="sim-team sim-card" data-team={team} aria-label={'Team ' + team}>
          <h3>Team {team}</h3>
          {!units.length && <p>No units on this team.</p>}
          {units.map(u => {
            const start = number;
            number += u.count;
            return <div className="sim-unit" key={u.id}>
              <div className="sim-row">
                <div className="sim-description">
                  <strong title={u.name}>{u.count}× {u.name}</strong>
                  <small>HP {u.hp} · Move {u.moveInches}" · Range {u.rangeInches}"</small>
                </div>
                <button onClick={() => guard(() => set(u))}>Edit</button>
                <button aria-label={'Duplicate ' + u.name} onClick={() => guard(() => set(duplicateUnit(u.id)))}><Copy size={16}/></button>
                <button aria-label={'Remove ' + u.name} onClick={() => {
                  if (draft?.id === u.id) guard(() => { close(); deleteUnit(u.id); });
                  else deleteUnit(u.id);
                }}><Trash2 size={16}/></button>
              </div>
              <div className="sim-wrap" aria-label="Unit tokens" role="group">
                {Array.from({ length: Math.min(u.count, 12) }, (_, i) => <span key={i}>{start + i}</span>)}
                {u.count > 12 && <>…<span>{number - 1}</span></>}
              </div>
            </div>;
          })}
        </section>;
      })}
      <button className="sim-action sim-new" onClick={() => guard(() => set({
        id: uid(), name: '', team: 'A', hp: 3, count: 1, moveInches: 6, rangeInches: 12,
      }))}>+ Add unit template</button>
    </div>
    {draft && <form className="sim-editor" aria-label="Unit template" onSubmit={e => {
      e.preventDefault();
      saveUnit(draft);
      set(undefined);
    }}>
      <Back cancel={close}/>
      <h3>Unit template</h3>
      <div className="sim-fields">
        <label>Unit name<input autoFocus required pattern=".*\S.*" value={draft.name} onChange={e => set({ ...draft, name: e.target.value })}/></label>
        <label>Team<select value={draft.team} onChange={e => set({ ...draft, team: e.target.value as UnitTemplate['team'] })}>
          <option value="A">Team A</option><option value="B">Team B</option>
        </select></label>
        <NumberField label="Count" value={draft.count} min={1} onChange={count => set({ ...draft, count })}/>
        <NumberField label="HP" value={draft.hp} min={1} onChange={hp => set({ ...draft, hp })}/>
        <NumberField label="Move (inches)" value={draft.moveInches} min={0} step="any" onChange={moveInches => set({ ...draft, moveInches })}/>
        <NumberField label="Range (inches)" value={draft.rangeInches} min={0} step="any" onChange={rangeInches => set({ ...draft, rangeInches })}/>
      </div>
      <EditorActions cancel={close}><button className="sim-primary">Save unit</button></EditorActions>
    </form>}
  </>;
}
