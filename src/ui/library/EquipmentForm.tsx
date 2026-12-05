/** Equipment editor, including the weapon profile that used to be a sub-dialog. */
import { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { Button, Checkbox, InlineMessage } from '../components';
import type { EquipmentDefinition, EquipmentKind, StatDefinition, WeaponDefinition, WeaponRangeBand, WeaponTargetShape } from '../../simulation/content';
import type { Mechanic } from '../../simulation/mechanics';
import { readRecords } from '../../simulation/storage';
import { NumberInput, Section, SelectInput, TagsInput, TextInput, useFieldError } from './fields';

export const EQUIPMENT_KINDS: Array<{ value: EquipmentKind; label: string }> = [
  { value: 'weapon', label: 'Weapon' }, { value: 'armor', label: 'Armor' }, { value: 'equipment', label: 'Equipment' },
  { value: 'ability', label: 'Ability' }, { value: 'status', label: 'Status' }, { value: 'skill', label: 'Skill' },
];
const defaultWeapon = (): WeaponDefinition => ({ check: null, rangeBands: [{ name: 'Effective', min: 0, max: 12, modifier: 0 }], damage: 1, penetration: 0, ammunition: null, targetShape: 'single', areaSize: 3, coneAngle: 60, lineWidth: 1 });

export function mechanicFormula(mechanic: Mechanic): string {
  const modifier = mechanic.modifier ? ` ${mechanic.modifier > 0 ? '+' : ''}${mechanic.modifier}` : '';
  if (mechanic.mode === 'count_successes') return `${mechanic.count}d${mechanic.sides} successes >= ${mechanic.target}`;
  if (mechanic.goal === 'opposed') return `${mechanic.count}d${mechanic.sides}${modifier} opposed`;
  return `${mechanic.count}d${mechanic.sides}${modifier} ${mechanic.goal} ${mechanic.target}`;
}

export function EquipmentForm({ item, stats, isNew, onChange }: { item: EquipmentDefinition; stats: StatDefinition[]; isNew: boolean; onChange: (patch: Partial<EquipmentDefinition>) => void }) {
  return <>
    <Section title="Basics">
      <TextInput field="name" label="Item name" value={item.name} autoFocus={isNew} onChange={name => onChange({ name })} />
      <div className="lib-pair">
        <SelectInput field="kind" label="Catalog kind" value={item.kind} onChange={value => { const kind = value as EquipmentKind; onChange({ kind, ...(kind === 'weapon' ? {} : { weapon: undefined }) }); }}>
          {EQUIPMENT_KINDS.map(kind => <option key={kind.value} value={kind.value}>{kind.label}</option>)}
        </SelectInput>
        <NumberInput field="cost" label="Item point cost" value={item.cost} min={0} max={100000000} step={0.1} onChange={cost => onChange({ cost })} />
      </div>
    </Section>
    {item.kind === 'weapon' && <WeaponSection weapon={item.weapon} onChange={weapon => onChange({ weapon })} />}
    <Section title="Slots & restrictions">
      <div className="lib-pair">
        <TextInput field="slot" label="Slot name" value={item.slot} help="Leave empty if it takes no slot." onChange={slot => onChange({ slot })} />
        <NumberInput field="slotCost" label="Slot cost" value={item.slotCost} min={0} max={1000000} step={0.1} onChange={slotCost => onChange({ slotCost })} />
      </div>
      <TagsInput field="requiredTags" label="Required unit tags" value={item.requiredTags} onChange={requiredTags => onChange({ requiredTags })} />
      <TagsInput field="tags" label="Item tags" value={item.tags ?? []} onChange={tags => onChange({ tags })} />
    </Section>
    <Section title="Stat modifiers">
      {stats.length === 0 && <p className="lib-help">Create a stat first. Modifiers will appear here.</p>}
      <div className="lib-pair">{stats.map(stat => <NumberInput key={stat.id} field={`statModifiers.${stat.id}`} label={`${stat.name} modifier`} value={item.statModifiers[stat.id] ?? 0} min={-1000000} max={1000000} step={0.1} onChange={value => onChange({ statModifiers: { ...item.statModifiers, [stat.id]: value } })} />)}</div>
      {stats.length > 0 && <p className="lib-help">Bonuses apply to checks that use the matching stat. The kind alone does not run combat or status effects.</p>}
    </Section>
    <Section title="Notes">
      <label className="lib-textarea"><span>Notes</span><textarea aria-label="Equipment notes" data-field="notes" value={item.notes} maxLength={1000} rows={3} onChange={event => onChange({ notes: event.target.value })} /></label>
    </Section>
  </>;
}

function WeaponSection({ weapon, onChange }: { weapon?: WeaponDefinition; onChange: (weapon: WeaponDefinition) => void }) {
  const [mechanics, setMechanics] = useState<Mechanic[]>([]);
  const [mechanicError, setMechanicError] = useState('');
  const checkError = useFieldError('weapon.check');
  useEffect(() => {
    let active = true;
    readRecords<Mechanic>('mechanics').then(value => { if (active) setMechanics(value); }).catch(reason => { if (active) setMechanicError((reason as Error).message); });
    return () => { active = false; };
  }, []);
  if (!weapon) return <Section title="Weapon profile">
    <p className="lib-help">Add range, damage, targeting, ammunition and an optional saved attack check.</p>
    <Button onClick={() => onChange(defaultWeapon())}>Configure weapon</Button>
  </Section>;
  const update = (patch: Partial<WeaponDefinition>) => onChange({ ...weapon, ...patch });
  const band = (index: number, patch: Partial<WeaponRangeBand>) => update({ rangeBands: weapon.rangeBands.map((entry, row) => row === index ? { ...entry, ...patch } : entry) });
  const areaLabel = weapon.targetShape === 'circle' ? 'Circle diameter' : weapon.targetShape === 'cone' ? 'Cone length' : weapon.targetShape === 'line' ? 'Line length' : 'Area size';
  const captured = weapon.check && !mechanics.some(mechanic => mechanic.id === weapon.check?.id) ? weapon.check : null;
  return <Section title="Weapon profile">
    <SelectInput field="weapon.check" label="Saved attack check" value={weapon.check?.id ?? ''} help={weapon.check ? `Captured check: ${weapon.check.name} · ${mechanicFormula(weapon.check)}` : 'A private copy of the check is kept with the weapon.'} onChange={value => { const found = mechanics.find(mechanic => mechanic.id === value); update({ check: found ? structuredClone(found) : value === captured?.id ? captured : null }); }}>
      <option value="">No saved check</option>
      {captured && <option value={captured.id}>{captured.name} (captured)</option>}
      {mechanics.map(mechanic => <option key={mechanic.id} value={mechanic.id}>{mechanic.name}</option>)}
    </SelectInput>
    {checkError && <InlineMessage tone="error">{checkError}</InlineMessage>}
    {mechanicError && <InlineMessage tone="error">Saved checks are unavailable: {mechanicError}</InlineMessage>}
    <h4>Range bands</h4>
    {weapon.rangeBands.map((entry, index) => <div className="lib-row" key={`${index}-${weapon.rangeBands.length}`}>
      <div className="lib-row-main">
        <TextInput field={`weapon.rangeBands[${index}].name`} label={`Range band ${index + 1} name`} value={entry.name} onChange={name => band(index, { name })} />
        <div className="lib-triple">
          <NumberInput field={`weapon.rangeBands[${index}].min`} label={`Range band ${index + 1} minimum`} value={entry.min} min={0} max={100000} step={0.1} onChange={min => band(index, { min })} />
          <NumberInput field={`weapon.rangeBands[${index}].max`} label={`Range band ${index + 1} maximum`} value={entry.max} min={0} max={100000} step={0.1} onChange={max => band(index, { max })} />
          <NumberInput field={`weapon.rangeBands[${index}].modifier`} label={`Range band ${index + 1} modifier`} value={entry.modifier} min={-1000000} max={1000000} onChange={modifier => band(index, { modifier })} />
        </div>
      </div>
      <Button variant="tertiary" className="lib-remove" aria-label={`Remove range band ${entry.name}`} disabled={weapon.rangeBands.length <= 1} onClick={() => update({ rangeBands: weapon.rangeBands.filter((_, row) => row !== index) })}><Trash2 size={16} aria-hidden="true" /></Button>
    </div>)}
    <Button onClick={() => update({ rangeBands: [...weapon.rangeBands, { name: `Band ${weapon.rangeBands.length + 1}`, min: Math.max(0, ...weapon.rangeBands.map(entry => entry.max || 0)), max: Math.max(0, ...weapon.rangeBands.map(entry => entry.max || 0)) + 6, modifier: 0 }] })}><Plus size={14} aria-hidden="true" />Add range band</Button>
    <h4>Damage and targeting</h4>
    <div className="lib-pair">
      <NumberInput field="weapon.damage" label="Damage" value={weapon.damage} min={0} max={1000000} onChange={damage => update({ damage })} />
      <NumberInput field="weapon.penetration" label="Penetration" value={weapon.penetration} min={0} max={1000000} onChange={penetration => update({ penetration })} />
      <NumberInput field="weapon.ammunition" label="Ammunition" value={weapon.ammunition ?? 0} min={0} max={1000000} onChange={ammunition => update({ ammunition })} />
      <Checkbox label="Unlimited ammunition" checked={weapon.ammunition === null} onChange={event => update({ ammunition: event.target.checked ? null : 0 })} />
      <SelectInput field="weapon.targetShape" label="Target shape" value={weapon.targetShape} onChange={value => { const targetShape = value as WeaponTargetShape; update({ targetShape, areaSize: targetShape === 'single' ? weapon.areaSize : Math.max(weapon.areaSize, 3), ...(targetShape === 'cone' && !weapon.coneAngle ? { coneAngle: 60 } : {}), ...(targetShape === 'line' && !weapon.lineWidth ? { lineWidth: 1 } : {}) }); }}>
        <option value="single">Single</option><option value="circle">Circle</option><option value="cone">Cone</option><option value="line">Line</option>
      </SelectInput>
      {weapon.targetShape !== 'single' && <NumberInput field="weapon.areaSize" label={areaLabel} value={weapon.areaSize} min={0.1} max={1000000} step={0.1} onChange={areaSize => update({ areaSize })} />}
      {weapon.targetShape === 'cone' && <NumberInput field="weapon.coneAngle" label="Cone angle" value={weapon.coneAngle ?? 60} min={0.1} max={180} onChange={coneAngle => update({ coneAngle })} />}
      {weapon.targetShape === 'line' && <NumberInput field="weapon.lineWidth" label="Line width" value={weapon.lineWidth ?? 1} min={0.1} max={100000} step={0.1} onChange={lineWidth => update({ lineWidth })} />}
    </div>
  </Section>;
}
