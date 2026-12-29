import { useLayoutEffect, useState } from 'react';
import NumberField from './NumberField';
import { uid } from '../../domain/model';
import type { BoardTrigger, Modifier, ModifierKind } from '../../simulation/simulateV2/types';

const names: Record<ModifierKind, string> = {
  flat_bonus: 'Flat +/−', extra_dice: 'Extra dice', advantage: 'Advantage / disadvantage',
  reroll: 'Re-roll', exploding: 'Exploding dice', target_shift: 'Target shift', auto_pass_fail: 'Auto-pass / fail',
};

function initialModifier(type: ModifierKind): Modifier {
  const id = uid();
  switch (type) {
    case 'flat_bonus': return { id, type, value: 1 };
    case 'extra_dice': return { id, type, count: 1 };
    case 'advantage': return { id, type, keep: 'highest' };
    case 'reroll': return { id, type, condition: 'ones', maxRerolls: 1 };
    case 'exploding': return { id, type, on: 'max' };
    case 'target_shift': return { id, type, delta: -1 };
    case 'auto_pass_fail': return { id, type, outcome: 'pass', onNatural: 6 };
  }
}

function Effects({ m, change }: { m: Modifier; change: (modifier: Modifier) => void }) {
  switch (m.type) {
    case 'flat_bonus': return <NumberField label="Bonus" value={m.value} step="any" onChange={value => change({ ...m, value })}/>;
    case 'target_shift': return <NumberField label="Target change" value={m.delta} step="any" onChange={delta => change({ ...m, delta })}/>;
    case 'extra_dice':
    case 'advantage': return <>
      {m.type === 'extra_dice' && <NumberField label="Extra dice" value={m.count} min={1} onChange={count => change({ ...m, count })}/>}
      <label>Keep<select value={m.keep ?? ''} onChange={e => {
        const keep = e.target.value;
        if (keep === 'highest' || keep === 'lowest') change({ ...m, keep });
        else if (m.type === 'extra_dice') change({ ...m, keep: undefined });
      }}>
        {m.type === 'extra_dice' && <option value="">All</option>}
        <option value="highest">Highest</option><option value="lowest">Lowest</option>
      </select></label>
    </>;
    case 'reroll': return <>
      <label>Re-roll<select value={m.condition} onChange={e => change({ ...m, condition: e.target.value as typeof m.condition })}>
        <option value="ones">Ones</option><option value="fails">Fails</option><option value="all">All</option>
      </select></label>
      <NumberField label="Max re-rolls" min={1} value={m.maxRerolls} onChange={maxRerolls => change({ ...m, maxRerolls })}/>
    </>;
    case 'exploding': return <>
      <label>Explode on<select value={m.on === 'max' ? 'max' : 'number'} onChange={e => change({ ...m, on: e.target.value === 'max' ? 'max' : 6 })}>
        <option value="max">Maximum</option><option value="number">Specific roll</option>
      </select></label>
      {m.on !== 'max' && <NumberField label="Roll" min={1} value={m.on} onChange={on => change({ ...m, on })}/>}
    </>;
    case 'auto_pass_fail': return <>
      <label>Outcome<select value={m.outcome} onChange={e => change({ ...m, outcome: e.target.value as typeof m.outcome })}>
        <option value="pass">Pass</option><option value="fail">Fail</option>
      </select></label>
      <NumberField label="On natural" min={1} value={m.onNatural} onChange={onNatural => change({ ...m, onNatural })}/>
    </>;
  }
}

function Trigger({ value, change }: { value?: BoardTrigger; change: (trigger: BoardTrigger) => void }) {
  return <>
    <label>Board trigger<select value={value?.kind ?? 'always'} onChange={e => {
      const kind = e.target.value;
      change(kind === 'near_terrain' ? { kind, tag: '', withinInches: 1 }
        : kind === 'range_gt' ? { kind, inches: 12 } : { kind: 'always' });
    }}>
      <option value="always">Always on</option><option value="near_terrain">Near tagged terrain</option>
      <option value="range_gt">Range &gt; X"</option>
    </select></label>
    {value?.kind === 'near_terrain' && <>
      <label>Terrain tag<input required pattern=".*\S.*" value={value.tag} onChange={e => change({ ...value, tag: e.target.value })}/></label>
      <NumberField label="Within (inches)" min={0} step="any" value={value.withinInches} onChange={withinInches => change({ ...value, withinInches })}/>
    </>}
    {value?.kind === 'range_gt' && <NumberField label="Range (inches)" min={0} step="any" value={value.inches} onChange={inches => change({ ...value, inches })}/>}
  </>;
}

export default function ModifierEditor({ initial, onApply, onCancel, setDirty }: {
  setDirty: (dirty: boolean) => void;
  initial?: Modifier; onApply: (m: Modifier) => void; onCancel: () => void;
}) {
  const [m, set] = useState(initial);
  useLayoutEffect(() => {
    setDirty(JSON.stringify(m) !== JSON.stringify(initial));
    return () => setDirty(false);
  }, [m, initial, setDirty]);
  return <form className="sim-mod-editor" aria-label="Modifier editor" onSubmit={e => {
    e.preventDefault();
    if (m) onApply({ ...m, label: m.label?.trim() || undefined,
      trigger: m.trigger?.kind === 'near_terrain' ? { ...m.trigger, tag: m.trigger.tag.trim() } : m.trigger });
  }}>
    <div className="sim-row">
      <h4>{initial ? 'Edit modifier' : 'Add modifier type'}</h4>
      {!m && <button type="button" onClick={onCancel}>Cancel</button>}
    </div>
    {!m && <div className="sim-wrap">
      {(Object.keys(names) as ModifierKind[]).map(type =>
        <button type="button" key={type} onClick={() => set(initialModifier(type))}>{names[type]}</button>)}
    </div>}
    {m && <div className="sim-fields">
      <label>Modifier type<select value={m.type} onChange={event => {
        const next = initialModifier(event.target.value as ModifierKind);
        set({ ...next, id: m.id, label: m.label, trigger: m.trigger });
      }}>
        {Object.entries(names).map(([type, name]) => <option key={type} value={type}>{name}</option>)}
      </select></label>
      <Effects m={m} change={set}/>
      <label>Label (optional)<input value={m.label ?? ''} onChange={e => set({ ...m, label: e.target.value })}/></label>
      <Trigger value={m.trigger} change={trigger => set({ ...m, trigger })}/>
    </div>}
    {m && <div className="sim-row">
      <button type="button" onClick={onCancel}>Cancel</button>
      <button className="sim-primary">{initial ? 'Update modifier' : 'Add modifier'}</button>
    </div>}
  </form>;
}
