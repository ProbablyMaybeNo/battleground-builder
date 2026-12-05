import type { FactionDefinition, StatDefinition } from '../../simulation/content';
import { NumberInput, Section, TextInput } from './fields';

export function StatEditor({ stat, saved, isNew, onChange }: { stat: StatDefinition; saved?: StatDefinition; isNew: boolean; onChange: (patch: Partial<StatDefinition>) => void }) {
  return <Section title="Basics">
    <TextInput field="name" label="Stat name" value={stat.name} autoFocus={isNew} onChange={name => onChange({ name })} />
    <div className="lib-pair">
      <NumberInput field="min" label="Minimum" value={stat.min} changedFrom={saved && stat.min > saved.min ? saved.min : undefined} min={-1000000} max={1000000} onChange={min => onChange({ min })} />
      <NumberInput field="max" label="Maximum" value={stat.max} changedFrom={saved && stat.max < saved.max ? saved.max : undefined} min={-1000000} max={1000000} onChange={max => onChange({ max })} />
    </div>
    <p className="lib-help">Renaming a stat keeps existing unit values connected.</p>
  </Section>;
}

export function FactionEditor({ faction, isNew, onChange }: { faction: FactionDefinition; isNew: boolean; onChange: (patch: Partial<FactionDefinition>) => void }) {
  return <Section title="Basics">
    <TextInput field="name" label="Faction name" value={faction.name} autoFocus={isNew} onChange={name => onChange({ name })} />
    <label className="lib-colour"><span>Faction color</span><input aria-label="Faction color" type="color" data-field="color" value={faction.color} onChange={event => onChange({ color: event.target.value })} /></label>
    <p className="lib-help">An optional label to tell factions apart in the Library. A faction that units or teams use cannot be deleted.</p>
  </Section>;
}
