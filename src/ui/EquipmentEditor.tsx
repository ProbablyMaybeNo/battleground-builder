import { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { Action, NumberField, TextField } from './Controls';
import { profileCost, profileStatBonuses, type ContentDocument, type EquipmentDefinition, type EquipmentKind, type StatDefinition, type UnitLoadoutEntry, type UnitProfile, type WeaponDefinition, type WeaponRangeBand, type WeaponTargetShape } from '../simulation/content';
import { LIBRARY_VALIDATION_ERROR_ID } from './LibraryValidationMessage';
import type { Mechanic } from '../simulation/mechanics';
import { readRecords } from '../simulation/storage';

const KINDS: EquipmentKind[] = ['weapon', 'armor', 'equipment', 'ability', 'status', 'skill' as EquipmentKind];
const defaultWeapon = (): WeaponDefinition => ({ check: null, rangeBands: [{ name: 'Effective', min: 0, max: 12, modifier: 0 }], damage: 1, penetration: 0, ammunition: null, targetShape: 'single', areaSize: 3, coneAngle: 60, lineWidth: 1 });
const copyMechanic = (value: Mechanic): Mechanic => structuredClone(value);

export function EquipmentEditor({
  editorOnly = false,
  items,
  stats,
  selected,
  item,
  busy,
  onAdd,
  onSelect,
  onRemove,
  onChange,
  invalidFields,
}: {
  editorOnly?: boolean;
  items: EquipmentDefinition[];
  stats: StatDefinition[];
  selected: string;
  item?: EquipmentDefinition;
  busy: boolean;
  onAdd: () => void;
  onSelect: (id: string) => void;
  onRemove: () => void;
  onChange: (patch: Partial<EquipmentDefinition>) => void;
  invalidFields?: ReadonlySet<string>;
}) {
  const [mechanics, setMechanics] = useState<Mechanic[]>([]);
  const [mechanicError, setMechanicError] = useState('');
  useEffect(() => {
    let active = true;
    readRecords<Mechanic>('mechanics').then(value => { if (active) setMechanics(value); }).catch(reason => { if (active) setMechanicError((reason as Error).message); });
    return () => { active = false; };
  }, []);
  const weapon = item?.weapon;
  const updateWeapon = (patch: Partial<WeaponDefinition>) => { if (item) onChange({ weapon: { ...(item.weapon ?? defaultWeapon()), ...patch } }); };
  const setWeaponEnabled = () => { if (item) onChange({ weapon: item.weapon ?? defaultWeapon() }); };
  const updateBand = (index: number, patch: Partial<WeaponRangeBand>) => { if (weapon) updateWeapon({ rangeBands: weapon.rangeBands.map((band, row) => row === index ? { ...band, ...patch } : band) }); };
  const addBand = () => { if (weapon) updateWeapon({ rangeBands: [...weapon.rangeBands, { name: `Band ${weapon.rangeBands.length + 1}`, min: 0, max: 0, modifier: 0 }] }); };
  const removeBand = (index: number) => { if (weapon) updateWeapon({ rangeBands: weapon.rangeBands.filter((_, row) => row !== index) }); };
  return <>
    {!editorOnly && <>
    <div className="catalog-head">Saved Equipment</div>
    <div className="entity-list" aria-label="Saved Equipment">
      {items.length === 0 && <p className="hint">No saved equipment yet.</p>}
      {items.map(entry => <div className={`catalog-row ${entry.id === selected ? 'active' : ''}`} key={entry.id}>
        <button className="catalog-pick" onClick={() => onSelect(entry.id)} aria-pressed={entry.id === selected}>
          <span>{entry.name}</span><small>{entry.kind}</small>
        </button>
        {entry.id === selected && <button className="icon-button" aria-label={`Delete ${entry.name}`} disabled={busy} onClick={onRemove}><Trash2 size={15} /></button>}
      </div>)}
    </div>
    <Action className="full" disabled={busy} onClick={onAdd}><Plus size={14} />New equipment</Action></>}
    {item && <><section className="authoring-columns"><div className="editor-section">
      <div className="section-label">EQUIPMENT / SAVED ITEM</div>
      <TextField label="Item name" value={item.name} invalid={invalidFields?.has('name')} errorId={LIBRARY_VALIDATION_ERROR_ID} onChange={name => onChange({ name })} />
      <NumberField label="Item point cost" value={item.cost} min={0} max={100000000} step={0.1} invalid={invalidFields?.has('cost')} errorId={LIBRARY_VALIDATION_ERROR_ID} onChange={cost => onChange({ cost })} />
      <label className={`field${invalidFields?.has('kind') ? ' field-invalid' : ''}`}><span>Catalog kind</span><select aria-label="Catalog kind" aria-invalid={invalidFields?.has('kind') || undefined} aria-errormessage={invalidFields?.has('kind') ? LIBRARY_VALIDATION_ERROR_ID : undefined} value={item.kind} onChange={event => { const kind = event.target.value; if (isEquipmentKind(kind)) onChange({ kind, ...(kind === 'weapon' ? {} : { weapon: undefined }) }); }}>{KINDS.map(kind => <option key={kind} value={kind}>{kind}</option>)}</select></label>
      <details><summary>Slots &amp; restrictions</summary><div className="field-grid">
        <TextField label="Slot name" value={item.slot} invalid={invalidFields?.has('slot')} errorId={LIBRARY_VALIDATION_ERROR_ID} onChange={slot => onChange({ slot })} />
        <NumberField label="Slot cost" value={item.slotCost} min={0} max={1000000} step={0.1} invalid={invalidFields?.has('slotCost')} errorId={LIBRARY_VALIDATION_ERROR_ID} onChange={slotCost => onChange({ slotCost })} />
      </div>

      <TextField label="Required unit tags" value={item.requiredTags.join(', ')} onChange={value => onChange({ requiredTags: splitTags(value) })} />
      <TextField label="Item tags" value={(item.tags ?? []).join(', ')} onChange={value => onChange({ tags: splitTags(value) })} />
      </details></div><div className="editor-section"><details><summary>Stat modifiers</summary><div className="field-grid">
      {stats.length === 0 && <p className="hint">Define a stat first. Modifiers will appear here.</p>}
      {stats.map(stat => <NumberField key={stat.id} label={`${stat.name} modifier`} value={item.statModifiers[stat.id] ?? 0} min={-1000000} max={1000000} step={0.1} invalid={invalidFields?.has(`modifier:${stat.id}`)} errorId={LIBRARY_VALIDATION_ERROR_ID} onChange={value => onChange({ statModifiers: { ...item.statModifiers, [stat.id]: value } })} />)}
      </div></details><details><summary>Notes</summary><label className="field"><span>Notes</span><textarea aria-label="Equipment notes" value={item.notes} maxLength={1000} rows={3} onChange={event => onChange({ notes: event.target.value })} /></label>
      </details></div></section>
      {item.kind === 'weapon' && <WeaponEditor weapon={weapon} mechanics={mechanics} mechanicError={mechanicError} onConfigure={setWeaponEnabled} onChange={updateWeapon} onBandChange={updateBand} onAddBand={addBand} onRemoveBand={removeBand} />}
      <p className="hint">Bonuses are available to checks that use the matching stat. Catalog kind alone does not execute combat or status effects.</p>
    </>}
  </>;
}

function WeaponEditor({ weapon, mechanics, mechanicError, onConfigure, onChange, onBandChange, onAddBand, onRemoveBand }: { weapon?: WeaponDefinition; mechanics: Mechanic[]; mechanicError: string; onConfigure: () => void; onChange: (patch: Partial<WeaponDefinition>) => void; onBandChange: (index: number, patch: Partial<WeaponRangeBand>) => void; onAddBand: () => void; onRemoveBand: (index: number) => void }) {
  if (!weapon) return <section className="mechanic-result"><div className="section-label">WEAPON PROFILE</div><p className="hint">Configure range, damage, targeting, ammunition, and an optional saved check for this weapon.</p><Action className="full" onClick={onConfigure}>Configure weapon</Action></section>;
  const areaLabel = weapon.targetShape === 'circle' ? 'Circle diameter' : weapon.targetShape === 'cone' ? 'Cone length' : weapon.targetShape === 'line' ? 'Line length' : 'Area size';
  const capturedCheck = weapon.check && !mechanics.some(mechanic => mechanic.id === weapon.check?.id) ? weapon.check : null;
  return <section className="mechanic-result" aria-label="Weapon configuration"><div className="section-label">WEAPON PROFILE</div><p className="hint">Weapon data is authored here for later combat execution. The selected check is captured independently.</p><div className="authoring-columns"><div><label className="field"><span>Saved attack check</span><select aria-label="Saved attack check" value={weapon.check?.id ?? ''} onChange={event => { const selected = mechanics.find(mechanic => mechanic.id === event.target.value); onChange({ check: selected ? copyMechanic(selected) : null }); }}><option value="">No saved check</option>{capturedCheck && <option value={capturedCheck.id}>{capturedCheck.name} (captured)</option>}{mechanics.map(mechanic => <option key={mechanic.id} value={mechanic.id}>{mechanic.name}</option>)}</select></label>{weapon.check && <div className="property-line"><span>Captured check</span><b>{weapon.check.name} · {mechanicFormula(weapon.check)}</b></div>}{mechanicError && <p className="hazard-note">Saved checks unavailable: {mechanicError}</p>}{weapon.check?.bindings?.length ? <p className="hint">Captured stat bindings are retained with this weapon check.</p> : null}<div className="section-label">RANGE BANDS</div>{weapon.rangeBands.map((band, index) => <div key={`${band.name}-${index}`} style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: 8, alignItems: 'end', marginBottom: 8 }}><TextField label={`Range band ${index + 1} name`} value={band.name} onChange={name => onBandChange(index, { name })} /><button className="icon-button" aria-label={`Remove range band ${band.name}`} disabled={weapon.rangeBands.length <= 1} onClick={() => onRemoveBand(index)}><Trash2 size={15} /></button><div className="field-grid" style={{ gridColumn: '1 / -1' }}><NumberField label={`Range band ${index + 1} minimum`} value={band.min} min={0} max={100000} step={0.1} suffix="in" onChange={min => onBandChange(index, { min })} /><NumberField label={`Range band ${index + 1} maximum`} value={band.max} min={0} max={100000} step={0.1} suffix="in" onChange={max => onBandChange(index, { max })} /><NumberField label={`Range band ${index + 1} modifier`} value={band.modifier} min={-1000000} max={1000000} step={1} onChange={modifier => onBandChange(index, { modifier })} /></div></div>)}<Action className="full" onClick={onAddBand}><Plus size={14} />Add range band</Action></div><div><div className="section-label">DAMAGE / TARGETING</div><div className="field-grid"><NumberField label="Damage" value={weapon.damage} min={0} max={1000000} step={1} onChange={damage => onChange({ damage })} /><NumberField label="Penetration" value={weapon.penetration} min={0} max={1000000} step={1} onChange={penetration => onChange({ penetration })} /></div><NumberField label="Ammunition" value={weapon.ammunition ?? 0} min={0} max={1000000} step={1} onChange={ammunition => onChange({ ammunition })} /><div className="toggle-row"><span>Unlimited ammunition</span><input aria-label="Unlimited ammunition" type="checkbox" checked={weapon.ammunition === null} onChange={event => onChange({ ammunition: event.target.checked ? null : 0 })} /></div><label className="field"><span>Target shape</span><select aria-label="Target shape" value={weapon.targetShape} onChange={event => { const targetShape = event.target.value as WeaponTargetShape; onChange({ targetShape, areaSize: targetShape === 'single' ? weapon.areaSize : Math.max(weapon.areaSize, 3), ...(targetShape === 'cone' && !weapon.coneAngle ? { coneAngle: 60 } : {}), ...(targetShape === 'line' && !weapon.lineWidth ? { lineWidth: 1 } : {}) }); }}><option value="single">Single</option><option value="circle">Circle</option><option value="cone">Cone</option><option value="line">Line</option></select></label>{weapon.targetShape !== 'single' && <NumberField label={areaLabel} value={weapon.areaSize} min={0.1} max={1000000} step={0.1} suffix="in" onChange={areaSize => onChange({ areaSize })} />}{weapon.targetShape === 'cone' && <NumberField label="Cone angle" value={weapon.coneAngle ?? 60} min={0.1} max={180} step={1} suffix="°" onChange={coneAngle => onChange({ coneAngle })} />}{weapon.targetShape === 'line' && <NumberField label="Line width" value={weapon.lineWidth ?? 1} min={0.1} max={100000} step={0.1} suffix="in" onChange={lineWidth => onChange({ lineWidth })} />}</div></div></section>;
}

function mechanicFormula(mechanic: Mechanic): string {
  const modifier = mechanic.modifier ? ` ${mechanic.modifier > 0 ? '+' : ''}${mechanic.modifier}` : '';
  if (mechanic.mode === 'count_successes') return `${mechanic.count}d${mechanic.sides} successes >= ${mechanic.target}`;
  if (mechanic.goal === 'opposed') return `${mechanic.count}d${mechanic.sides}${modifier} opposed`;
  return `${mechanic.count}d${mechanic.sides}${modifier} ${mechanic.goal} ${mechanic.target}`;
}

export function UnitLoadoutEditor({
  unit,
  equipment,
  stats,
  content,
  onChange,
  invalidFields,
}: {
  unit: UnitProfile;
  equipment: EquipmentDefinition[];
  stats: StatDefinition[];
  content: ContentDocument;
  onChange: (patch: Partial<UnitProfile>) => void;
  invalidFields?: ReadonlySet<string>;
}) {
  const loadout = unit.loadout ?? [];
  const slots = unit.slots ?? {};
  const tags = unit.tags ?? [];
  const addSlot = () => {
    let index = 1;
    while (Object.prototype.hasOwnProperty.call(slots, `slot ${index}`)) index += 1;
    onChange({ slots: { ...slots, [`slot ${index}`]: 1 } });
  };
  const addItem = () => {
    if (equipment[0]) onChange({ loadout: [...loadout, { equipmentId: equipment[0].id, quantity: 1 }] });
  };
  const updateLoadout = (index: number, patch: Partial<UnitLoadoutEntry>) => onChange({ loadout: loadout.map((entry, row) => row === index ? { ...entry, ...patch } : entry) });
  const previewProfile = () => ({ ...content, profiles: content.profiles.map(profile => profile.id === unit.id ? { ...profile, ...unit } : profile) });
  let totalCost: number | null = null;
  let bonuses: Record<string, number> = {};
  try {
    totalCost = profileCost(previewProfile(), unit);
  } catch {
    totalCost = null;
  }
  try {
    bonuses = profileStatBonuses(previewProfile(), unit);
  } catch {
    bonuses = {};
  }
  return <>
    <div className="section-label">UNIT TAGS</div>
    <TextField label="Unit tags" value={tags.join(', ')} invalid={invalidFields?.has('tags')} errorId={LIBRARY_VALIDATION_ERROR_ID} onChange={value => onChange({ tags: splitTags(value) })} />
    <NumberField label="Base point cost" value={unit.baseCost ?? 0} min={0} max={100000000} step={0.1} invalid={invalidFields?.has('baseCost')} errorId={LIBRARY_VALIDATION_ERROR_ID} onChange={baseCost => onChange({ baseCost })} />
    <details><summary>Slot capacities ({Object.keys(slots).length})</summary>
    {Object.entries(slots).map(([name, capacity]) => <div key={name} style={{ display: 'grid', gridTemplateColumns: '1fr auto auto', gap: 8, alignItems: 'end', marginBottom: 8 }}>
      <TextField label="Slot name" value={name} invalid={invalidFields?.has(`slots:${name}`)} errorId={LIBRARY_VALIDATION_ERROR_ID} onChange={nextName => { if (!nextName || nextName === name || Object.prototype.hasOwnProperty.call(slots, nextName)) return; const next = { ...slots }; delete next[name]; next[nextName] = capacity; onChange({ slots: next }); }} />
      <NumberField label={`${name} capacity`} value={capacity} min={0} max={1000000} step={0.1} invalid={invalidFields?.has(`slots:${name}`)} errorId={LIBRARY_VALIDATION_ERROR_ID} onChange={nextCapacity => onChange({ slots: { ...slots, [name]: nextCapacity } })} />
      <button className="icon-button" aria-label={`Remove ${name} slot`} onClick={() => { const next = { ...slots }; delete next[name]; onChange({ slots: next }); }}><Trash2 size={15} /></button>
    </div>)}
    <Action className="full" disabled={false} onClick={addSlot}><Plus size={14} />Add slot capacity</Action>
    </details><details open><summary>Loadout ({loadout.length})</summary>
    {loadout.length === 0 && <p className="hint">No equipment assigned to this unit.</p>}
    {loadout.map((entry, index) => {
      const selected = equipment.find(candidate => candidate.id === entry.equipmentId);
      return <div key={`${entry.equipmentId}-${index}`} className="roster-edit-row">
        <label className="field"><span>Item {index + 1}</span><select aria-label={`Loadout item ${index + 1}`} value={entry.equipmentId} onChange={event => updateLoadout(index, { equipmentId: event.target.value })}>{equipment.map(candidate => <option key={candidate.id} value={candidate.id}>{candidate.name} · {candidate.kind}</option>)}</select></label>
        <button className="icon-button" aria-label={`Remove ${selected?.name ?? 'item'} from loadout`} onClick={() => onChange({ loadout: loadout.filter((_, row) => row !== index) })}><Trash2 size={15} /></button>
        <div className="roster-quantity"><NumberField label={`Quantity for item ${index + 1}`} value={entry.quantity} min={1} max={10000} invalid={invalidFields?.has(`loadout:${index}:quantity`)} errorId={LIBRARY_VALIDATION_ERROR_ID} onChange={quantity => updateLoadout(index, { quantity })} /></div>
        {selected && selected.requiredTags.length > 0 && <p className="hint" style={{ gridColumn: '1 / -1' }}>Requires tags: {selected.requiredTags.join(', ')}</p>}
      </div>;
    })}
    <Action className="full" disabled={equipment.length === 0} onClick={addItem}><Plus size={14} />Add loadout item</Action>
    </details><section className="mechanic-result" aria-label="Loadout preview">
      <div className="section-label">LOADOUT PREVIEW</div>
      <div className="property-line"><span>Total points</span><b>{totalCost === null ? 'Unavailable until valid' : totalCost}</b></div>
      <div className="property-line"><span>Stat bonuses</span><b>{Object.values(bonuses).every(value => value === 0) ? 'None' : stats.filter(stat => bonuses[stat.id] !== undefined && bonuses[stat.id] !== 0).map(stat => `${stat.name} ${formatModifier(bonuses[stat.id])}`).join(' · ')}</b></div>
      <p className="hint">Bonuses contribute when a matching stat is used in a check.</p>
    </section>
  </>;
}

function splitTags(value: string): string[] {
  return [...new Set(value.split(',').map(tag => tag.trim()).filter(Boolean))];
}

function isEquipmentKind(value: string): value is EquipmentKind { return KINDS.some(kind => kind === value); }

function formatModifier(value: number): string { return value > 0 ? `+${value}` : String(value); }
