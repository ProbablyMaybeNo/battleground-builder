import { Copy, Trash2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { diceTypes, rollModes, type Mechanic, type Modifier, type TargetRule } from '../../simulation/simulateV2/types';
import { newMechanic } from '../../state/simulateRulesets';
import ModifierEditor from './ModifierEditor';
import { Back, EditorActions, useEditorGuard } from './RulesetEditor';
import NumberField from './NumberField';
import { useRulesets } from './RulesetsProvider';
import { diceSummary, effectSummary, triggerSummary } from './summaries';

const targets: TargetRule[] = [{ kind: 'none' }, { kind: 'gte', value: 7 }, { kind: 'lte_stat', statId: '' }, { kind: 'opposed' }];

function DiceFields({ m, change }: { m: Mechanic; change: (fields: Partial<Mechanic>) => void }) {
  const t = m.target;
  return <>
    <div className="sim-dice">
      <NumberField label="Dice count" min={1} max={20} value={m.diceCount} onChange={diceCount => change({ diceCount })}/>
      <span aria-hidden="true">×</span>
      <label>Dice type<select value={m.diceType} onChange={e => change({ diceType: e.target.value as Mechanic['diceType'] })}>
        {diceTypes.map(type => <option key={type}>{type}</option>)}
      </select></label>
      <label>Roll mode<select value={m.rollMode} onChange={e => change({ rollMode: e.target.value as Mechanic['rollMode'] })}>
        {Object.entries(rollModes).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
      </select></label>
    </div>
    <div className="sim-fields">
      <label>Target (optional)<select value={t?.kind ?? 'none'} onChange={e => change({ target: targets.find(t => t.kind === e.target.value) })}>
        <option value="none">None</option><option value="gte">≥ target</option>
        <option value="lte_stat">≤ stat</option><option value="opposed">Opposed</option>
      </select></label>
      {t?.kind === 'gte' && <NumberField label="Target value" value={t.value} step="any" onChange={value => change({ target: { ...t, value } })}/>}
      {t?.kind === 'lte_stat' && <label>Stat<input value={t.statId} required pattern=".*\S.*" onChange={e => change({ target: { ...t, statId: e.target.value } })}/></label>}
    </div>
  </>;
}

function Modifiers({ modifiers, change, editing, setEditing, setDirty }: {
  setDirty: (dirty: boolean) => void;
  modifiers: Modifier[]; change: (list: Modifier[]) => void;
  editing?: Modifier | 'new'; setEditing: (m?: Modifier | 'new') => void;
}) {
  const trigger = useRef<HTMLButtonElement>(null);
  function close() { setEditing(); trigger.current?.focus(); }
  return <>
    <div className="sim-wrap">
      {modifiers.map(m => {
        const title = [m.label, effectSummary(m)].filter(Boolean).join(' · ');
        const condition = triggerSummary(m.trigger);
        return <div key={m.id} className="sim-chip">
          <button aria-label={'Edit modifier ' + title + (condition ? ', ' + condition : '')} onClick={() => setEditing(m)}>
            {title}{condition && <small>{condition}</small>}
          </button>
          <button aria-label={'Remove modifier ' + title} onClick={() => {
            change(modifiers.filter(item => item.id !== m.id));
          }}>×</button>
        </div>;
      })}
      <button className="sim-action" ref={trigger} aria-expanded={!!editing}
        onClick={() => setEditing(editing ? undefined : 'new')}>+ Add Modifier</button>
    </div>
    {editing && <ModifierEditor setDirty={setDirty} key={editing === 'new' ? editing : editing.id} initial={editing === 'new' ? undefined : editing}
      onCancel={close} onApply={value => {
        change(editing === 'new' ? [...modifiers, value] : modifiers.map(m => m.id === value.id ? value : m));
        close();
      }}/>}
  </>;
}

export default function MechanicBuilder({ onTest, confirmDelete, startNew, startEditId }: {
  startNew?: boolean; startEditId?: string;
  onTest: (id: string) => void; confirmDelete: (name: string, remove: () => void, deletingDraft: boolean) => void;
}) {
  const { active, saveMechanic, deleteMechanic, duplicateMechanic, addSampleMechanic, storageOk } = useRulesets();
  const { mechanics } = active;
  const core = mechanics.find(m => m.isCore);
  const [initial, setInitial] = useState(() => startNew ? newMechanic(active) : mechanics.find(item => item.id === startEditId));
  const [draft, setDraft] = useState(initial);
  const [modifierDirty, setModifierDirty] = useState(false);
  const guard = useEditorGuard(draft, initial, modifierDirty);
  const [editing, setEditing] = useState<Modifier | 'new'>();
  const [saved, setSaved] = useState(false);
  const nameRef = useRef<HTMLInputElement>(null);
  const m = draft ?? mechanics[0];
  // Opened from a + Mod popover: the requested mechanic is already in the editor, so put the cursor on its name.
  useEffect(() => { if (startEditId) requestAnimationFrame(() => { nameRef.current?.focus(); nameRef.current?.select(); }); }, [startEditId]);
  function change(fields: Partial<Mechanic>) {
    if (!draft) setInitial(m);
    setDraft({ ...m, ...fields });
    setSaved(false);
  }
  function cancel() {
    setInitial(undefined);
    setDraft(undefined);
    setEditing(undefined);
    setSaved(false);
  }
  function edit(next: Mechanic) {
    setInitial(next);
    setDraft(next);
    setSaved(false);
    setEditing(undefined);
    requestAnimationFrame(() => { nameRef.current?.focus(); nameRef.current?.select(); });
  }
  return <>
    {m && <section className="sim-editor" data-open={!!draft} aria-label="Edit Mechanic">
      <Back cancel={cancel}/>
      <h3>Edit Mechanic</h3>
      <form id="mechanic-form" onSubmit={e => {
        e.preventDefault();
        if (editing) return;
        const value = { ...m, name: m.name.trim() };
        saveMechanic(value);
        setInitial(value);
        setDraft(value);
        setSaved(true);
      }}>
        <div className="sim-row">
          <input ref={nameRef} aria-label="Mechanic name" placeholder="Name this mechanic" required pattern=".*\S.*"
            value={m.name} onChange={e => change({ name: e.target.value })}/>
        </div>
        <button type="button" className="sim-core" aria-label="★ Core Mechanic" aria-pressed={m.isCore}
          onClick={() => change({ isCore: !m.isCore })}>
          <strong>★ Core Mechanic</strong>
          <small>Sets dice, target and modifiers for new mechanics.</small>
        </button>
        <DiceFields m={m} change={change}/>
      </form>
      <Modifiers modifiers={m.modifiers} change={modifiers => change({ modifiers })} editing={editing} setEditing={setEditing} setDirty={setModifierDirty}/>
      <EditorActions cancel={cancel}>
        <button form="mechanic-form" className="sim-primary" disabled={!!editing} aria-live="polite">{saved && storageOk && !modifierDirty ? '✓ Saved' : 'Save'}</button>
      </EditorActions>
    </section>}
    <section className="sim-list sim-mechanics" aria-label="All Mechanics">
      <h3>All Mechanics ({mechanics.length})</h3>
      {!mechanics.length && <div className="sim-empty-list">
        <p>No mechanics yet. A mechanic is one dice roll the simulator can make, such as an attack.</p>
        <button className="sim-action" onClick={() => {
          const copy = addSampleMechanic();
          requestAnimationFrame(() => document.querySelector<HTMLElement>(`[aria-label="Duplicate mechanic ${copy.name}"]`)
            ?.closest('.sim-mechanic')?.querySelector<HTMLElement>('button')?.focus());
        }}>Start from Attack Roll</button>
      </div>}
      {!core && <p>No core mechanic. New mechanics start from defaults.</p>}
      {mechanics.map(item => <div key={item.id} className="sim-mechanic" data-editing={m?.id === item.id}>
        <div className="sim-description">
          <div className="sim-row">
            <strong title={item.name}>{item.name}</strong>
            {item.isCore && <span>★ Core</span>}
            {m?.id === item.id && <span>Editing</span>}
          </div>
          <small title={diceSummary(item)}>{diceSummary(item)}</small>
        </div>
        <div className="sim-row">
          <button onClick={() => guard(() => edit(item))}>Edit</button>
          <button className="sim-action" onClick={() => guard(() => onTest(item.id))}>Test →</button>
          <button aria-label={'Duplicate mechanic ' + item.name} onClick={() => guard(() => { const copy = duplicateMechanic(item.id); if (copy) edit(copy); })}><Copy size={16}/></button>
          <button aria-label={'Delete mechanic ' + item.name} onClick={() => confirmDelete(item.name, () => {
            deleteMechanic(item.id);
            if (draft?.id === item.id) cancel();
          }, draft?.id === item.id)}><Trash2 size={16}/></button>
        </div>
      </div>)}
      <button className="sim-action sim-new" onClick={() => guard(() => edit(newMechanic(active)))}>
        + New Mechanic{core && ' (uses Core defaults)'}
      </button>
    </section>
  </>;
}
