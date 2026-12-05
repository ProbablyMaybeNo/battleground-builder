import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { Button, InlineMessage } from '../components';
import type { ContentDocument, UnitLoadoutEntry, UnitProfile } from '../../simulation/content';
import { NumberInput, Section, SelectInput, TagsInput, TextInput, useFieldError } from './fields';
import { TokenPreview } from './Summary';

export function UnitForm({ unit, content, isNew, onChange }: { unit: UnitProfile; content: ContentDocument; isNew: boolean; onChange: (patch: Partial<UnitProfile>) => void }) {
  const factions = content.factions ?? [], equipment = content.equipment ?? [];
  const loadout = unit.loadout ?? [], slots = unit.slots ?? {};
  const rectangle = unit.baseShape === 'rectangle';
  const updateLoadout = (index: number, patch: Partial<UnitLoadoutEntry>) => onChange({ loadout: loadout.map((entry, row) => row === index ? { ...entry, ...patch } : entry) });
  const addSlot = () => {
    let index = 1;
    while (Object.hasOwn(slots, `slot ${index}`)) index += 1;
    onChange({ slots: { ...slots, [`slot ${index}`]: 1 } });
  };
  return <>
    <Section title="Basics">
      <TextInput field="name" label="Profile name" value={unit.name} autoFocus={isNew} onChange={name => onChange({ name })} />
      <div className="lib-pair">
        <SelectInput field="factionId" label="Faction" ariaLabel="Unit faction" value={unit.factionId ?? ''} onChange={value => onChange({ factionId: value || undefined })}>
          <option value="">No faction</option>{factions.map(faction => <option key={faction.id} value={faction.id}>{faction.name}</option>)}
        </SelectInput>
        <NumberInput field="baseCost" label="Base point cost" value={unit.baseCost ?? 0} min={0} max={100000000} step={0.1} onChange={baseCost => onChange({ baseCost })} />
      </div>
    </Section>
    <Section title="Stats">
      {content.stats.length === 0 && <p className="lib-help">Create a stat first. Unit values will appear here.</p>}
      <div className="lib-triple">{content.stats.map(stat => <NumberInput key={stat.id} field={`stats.${stat.id}`} label={stat.name} value={unit.stats[stat.id] ?? stat.min} min={stat.min} max={stat.max} onChange={value => onChange({ stats: { ...unit.stats, [stat.id]: value } })} />)}</div>
    </Section>
    <Section title="Token">
      <div className="lib-token">
        <div className="lib-pair">
          <SelectInput field="baseShape" label="Base shape" value={unit.baseShape ?? 'circle'} onChange={value => onChange({ baseShape: value as 'circle' | 'rectangle', baseDepth: value === 'rectangle' ? unit.baseDepth ?? unit.baseDiameter : undefined })}>
            <option value="circle">Circle</option><option value="rectangle">Rectangle</option>
          </SelectInput>
          <NumberInput field="baseDiameter" label={rectangle ? 'Base width' : 'Base diameter'} value={unit.baseDiameter} min={0.1} max={120} step={0.1} onChange={baseDiameter => onChange({ baseDiameter })} />
          {rectangle && <NumberInput field="baseDepth" label="Base depth" value={unit.baseDepth ?? unit.baseDiameter} min={0.1} max={120} step={0.1} onChange={baseDepth => onChange({ baseDepth })} />}
          <NumberInput field="silhouette" label="Silhouette height" value={unit.silhouette} min={0.1} max={120} step={0.1} onChange={silhouette => onChange({ silhouette })} />
          <NumberInput field="facing" label="Facing" value={unit.facing ?? 0} min={0} max={359} onChange={facing => onChange({ facing })} />
          <label className="lib-colour"><span>Token color</span><input aria-label="Token color" type="color" data-field="color" value={unit.color} onChange={event => onChange({ color: event.target.value })} /></label>
        </div>
        <TokenPreview unit={unit} />
      </div>
      <p className="lib-help">Sizes are in inches and facing in degrees. The token colour is used when the unit has no faction colour.</p>
    </Section>
    <Section title="Slots & loadout">
      <h4>Slot capacities</h4>
      {Object.entries(slots).map(([name, capacity]) => <SlotRow key={name} name={name} capacity={capacity} others={Object.keys(slots)}
        onRename={next => onChange({ slots: Object.fromEntries(Object.entries(slots).map(([key, value]) => [key === name ? next : key, value])) })}
        onCapacity={value => onChange({ slots: { ...slots, [name]: value } })}
        onRemove={() => onChange({ slots: Object.fromEntries(Object.entries(slots).filter(([key]) => key !== name)) })} />)}
      <Button onClick={addSlot}><Plus size={14} aria-hidden="true" />Add slot capacity</Button>
      <h4>Loadout</h4>
      {loadout.length === 0 && <p className="lib-help">{equipment.length ? 'No equipment assigned to this unit.' : 'Create equipment first, then add it here.'}</p>}
      {loadout.map((entry, index) => {
        const item = equipment.find(candidate => candidate.id === entry.equipmentId);
        return <div className="lib-row" key={`${index}-${loadout.length}`}>
          <div className="lib-row-main lib-pair">
            <SelectInput field={`loadout[${index}].equipmentId`} label={`Loadout item ${index + 1}`} value={entry.equipmentId} help={item?.requiredTags.length ? `Requires tags: ${item.requiredTags.join(', ')}` : undefined} onChange={equipmentId => updateLoadout(index, { equipmentId })}>
              {equipment.map(candidate => <option key={candidate.id} value={candidate.id}>{candidate.name} · {candidate.kind}</option>)}
            </SelectInput>
            <NumberInput field={`loadout[${index}].quantity`} label={`Quantity for item ${index + 1}`} value={entry.quantity} min={1} max={10000} onChange={quantity => updateLoadout(index, { quantity })} />
          </div>
          <Button variant="tertiary" className="lib-remove" aria-label={`Remove ${item?.name ?? 'item'} from loadout`} onClick={() => onChange({ loadout: loadout.filter((_, row) => row !== index) })}><Trash2 size={16} aria-hidden="true" /></Button>
        </div>;
      })}
      <Button disabled={equipment.length === 0} onClick={() => onChange({ loadout: [...loadout, { equipmentId: equipment[0].id, quantity: 1 }] })}><Plus size={14} aria-hidden="true" />Add loadout item</Button>
    </Section>
    <Section title="Tags & notes">
      <TagsInput field="tags" label="Unit tags" value={unit.tags ?? []} onChange={tags => onChange({ tags })} />
    </Section>
  </>;
}

/** The slot name is the record key, so it is applied when the field is left. */
function SlotRow({ name, capacity, others, onRename, onCapacity, onRemove }: { name: string; capacity: number; others: string[]; onRename: (name: string) => void; onCapacity: (value: number) => void; onRemove: () => void }) {
  const [text, setText] = useState(name);
  const [problem, setProblem] = useState('');
  const error = useFieldError(`slots.${name}`);
  const commit = () => {
    const next = text.trim();
    if (next === name) { setText(name); return; }
    if (!next || others.includes(next)) { setProblem(next ? `There is already a “${next}” slot.` : 'Give this slot a name.'); setText(name); return; }
    setProblem(''); onRename(next);
  };
  return <div className="lib-row">
    <div className="lib-row-main">
      <div className="lib-pair">
        <label className="lib-textfield"><span>Slot name</span><input aria-label="Slot name" value={text} maxLength={60} onChange={event => setText(event.target.value)} onBlur={commit} onKeyDown={event => { if (event.key === 'Enter') commit(); }} /></label>
        <NumberInput label={`${name} capacity`} value={capacity} min={0} max={1000000} step={0.1} onChange={onCapacity} />
      </div>
      {(problem || error) && <InlineMessage tone="error">{problem || error}</InlineMessage>}
    </div>
    <Button variant="tertiary" className="lib-remove" aria-label={`Remove ${name} slot`} onClick={onRemove}><Trash2 size={16} aria-hidden="true" /></Button>
  </div>;
}
