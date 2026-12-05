/** Read view of one entry. */
import type { ContentDocument, EquipmentDefinition, FactionDefinition, StatDefinition, Team, UnitProfile } from '../../simulation/content';
import { rosterNumbers } from '../../simulation/rosterIdentity';
import { EQUIPMENT_KINDS, mechanicFormula } from './EquipmentForm';
import { signed } from './format';
import type { Entry, EntryKind } from './validation';

type Rows = Array<[string, React.ReactNode]>;

export function DetailView({ content, kind, entry }: { content: ContentDocument; kind: EntryKind; entry: Entry }) {
  const statName = (id: string) => content.stats.find(stat => stat.id === id)?.name ?? 'Removed stat';
  const faction = (id?: string) => content.factions?.find(item => item.id === id)?.name ?? 'None';
  const groups: Array<[string, Rows]> = [];
  if (kind === 'stats') {
    const stat = entry as StatDefinition;
    groups.push(['Basics', [['Allowed range', `${stat.min} to ${stat.max}`]]]);
  } else if (kind === 'factions') {
    const item = entry as FactionDefinition;
    groups.push(['Basics', [['Label colour', <span className="lib-chip"><i style={{ background: item.color }} aria-hidden="true" />{item.color}</span>]]]);
  } else if (kind === 'equipment') {
    const item = entry as EquipmentDefinition;
    groups.push(['Basics', [['Kind', EQUIPMENT_KINDS.find(value => value.value === item.kind)?.label ?? item.kind], ['Point cost', item.cost]]]);
    if (item.weapon) groups.push(['Weapon profile', [['Attack check', item.weapon.check ? `${item.weapon.check.name} · ${mechanicFormula(item.weapon.check)}` : 'None'], ...item.weapon.rangeBands.map(band => [band.name, `${band.min}–${band.max}″, modifier ${signed(band.modifier)}`] as [string, string]), ['Damage', item.weapon.damage], ['Penetration', item.weapon.penetration], ['Ammunition', item.weapon.ammunition ?? 'Unlimited'], ['Target shape', item.weapon.targetShape]]]);
    groups.push(['Slots & restrictions', [['Slot', item.slot ? `${item.slot} (cost ${item.slotCost})` : 'None'], ['Required unit tags', item.requiredTags.join(', ') || 'None'], ['Item tags', item.tags?.join(', ') || 'None']]]);
    groups.push(['Stat modifiers', Object.entries(item.statModifiers).filter(([, value]) => value).map(([id, value]) => [statName(id), signed(value)])]);
    if (item.notes) groups.push(['Notes', [['Notes', item.notes]]]);
  } else if (kind === 'units') {
    const unit = entry as UnitProfile;
    groups.push(['Basics', [['Faction', faction(unit.factionId)], ['Base cost', `${unit.baseCost ?? 0} pts`]]]);
    groups.push(['Stats', content.stats.map(stat => [stat.name, unit.stats[stat.id] ?? stat.min])]);
    groups.push(['Slots & loadout', [...Object.entries(unit.slots ?? {}).map(([name, capacity]) => [`${name} capacity`, capacity] as [string, number]), ...(unit.loadout ?? []).map(row => [content.equipment?.find(item => item.id === row.equipmentId)?.name ?? 'Removed item', `×${row.quantity}`] as [string, string])]]);
    groups.push(['Tags', [['Unit tags', unit.tags?.join(', ') || 'None']]]);
  } else {
    const team = entry as Team;
    const numbers = rosterNumbers(team);
    groups.push(['Basics', [['Faction', faction(team.factionId)], ['Point limit', team.pointLimit ?? 'None']]]);
    groups.push(['Roster', team.units.map((row, index) => {
      const own = numbers[index].filter((value): value is number => value !== null);
      return [content.profiles.find(profile => profile.id === row.profileId)?.name ?? 'Removed unit', `×${row.quantity}${own.length ? ` · ${own.length > 8 ? `#${own.slice(0, 8).join(', #')}…` : `#${own.join(', #')}`}` : ''}`];
    })]);
    groups.push(['Squads & coherency', (team.squads ?? []).map(squad => [squad.name, squad.coherency === null ? 'No coherency distance' : `${squad.coherency}″`])]);
  }
  return <>{groups.map(([title, rows]) => <section className="lib-section" key={title} aria-label={title}>
    <h3>{title}</h3>
    {rows.length ? <dl className="lib-properties">{rows.map(([label, value], index) => <div key={`${label}-${index}`}><dt>{label}</dt><dd>{value}</dd></div>)}</dl> : <p className="lib-help">None yet.</p>}
  </section>)}</>;
}
