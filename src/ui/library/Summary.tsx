/** The pinned summary card, shown beside both the read view and the editor. */
import { profileCost, profileStatBonuses, rosterSummary, type ContentDocument, type EquipmentDefinition, type FactionDefinition, type StatDefinition, type Team, type UnitProfile } from '../../simulation/content';
import { rosterColor } from '../../simulation/rosterIdentity';
import { InlineMessage } from '../components';
import { plural, signed } from './format';
import { stripPaths, withEntry, type Entry, type EntryKind } from './validation';

export function TokenPreview({ unit }: { unit: UnitProfile }) {
  const width = Number.isFinite(unit.baseDiameter) && unit.baseDiameter > 0 ? unit.baseDiameter : 1;
  const depth = unit.baseShape === 'rectangle' ? (unit.baseDepth && unit.baseDepth > 0 ? unit.baseDepth : width) : width;
  const scale = 64 / Math.max(width, depth);
  const w = width * scale, d = depth * scale, facing = Number.isFinite(unit.facing) ? unit.facing! : 0;
  const size = unit.baseShape === 'rectangle' ? `${width} × ${depth}″ rectangle` : `${width}″ circle`;
  return <figure className="lib-preview">
    <svg viewBox="-48 -48 96 96" width="96" height="96" role="img" aria-label={`Token preview: ${size}, facing ${facing} degrees`}>
      <g transform={`rotate(${facing})`}>
        {unit.baseShape === 'rectangle' ? <rect x={-w / 2} y={-d / 2} width={w} height={d} fill={unit.color} /> : <circle r={w / 2} fill={unit.color} />}
        <path d={`M 0 ${-d / 2 - 12} L 6 ${-d / 2 - 2} L -6 ${-d / 2 - 2} Z`} className="lib-facing" />
      </g>
    </svg>
    <figcaption>{size} · height {unit.silhouette}″</figcaption>
  </figure>;
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return <div><dt>{label}</dt><dd>{value}</dd></div>;
}

export function Summary({ content, kind, entry }: { content: ContentDocument; kind: EntryKind; entry: Entry }) {
  const draft = withEntry(content, kind, entry);
  if (kind === 'units') {
    const unit = entry as UnitProfile;
    let cost: number | null = null, bonuses: Record<string, number> = {};
    try { cost = profileCost(draft, unit); bonuses = profileStatBonuses(draft, unit); } catch { cost = null; }
    const used = Object.entries(unit.slots ?? {}).map(([name, capacity]) => ({ name, capacity, used: (unit.loadout ?? []).reduce((sum, item) => { const found = content.equipment?.find(candidate => candidate.id === item.equipmentId); return sum + (found?.slot === name ? found.slotCost * item.quantity : 0); }, 0) }));
    const bonusText = content.stats.filter(stat => bonuses[stat.id]).map(stat => `${stat.name} ${signed(bonuses[stat.id])}`).join(' · ');
    return <aside className="lib-summary" aria-label="Loadout preview">
      <TokenPreview unit={unit} />
      <dl><Row label="Total points" value={cost === null ? 'Unavailable until valid' : cost} />
        {used.map(slot => <Row key={slot.name} label={`${slot.name} slots`} value={`${slot.used} / ${slot.capacity}`} />)}
        <Row label="Stat bonuses" value={bonusText || 'None'} /></dl>
    </aside>;
  }
  if (kind === 'teams') {
    const team = entry as Team;
    const summary = rosterSummary(draft, team);
    const position = content.teams.findIndex(item => item.id === team.id);
    return <aside className="lib-summary" aria-label="Roster summary">
      <div className="lib-chip"><i style={{ background: rosterColor(team, position < 0 ? content.teams.length : position) }} aria-hidden="true" /><b>{team.name || 'Unnamed roster'}</b></div>
      <dl><Row label="Models" value={summary.modelCount} /><Row label="Points" value={summary.points} />{team.pointLimit !== undefined && <Row label="Budget" value={team.pointLimit} />}</dl>
      {summary.errors.map(error => <InlineMessage tone="warning" key={error}>{stripPaths(error)}</InlineMessage>)}
    </aside>;
  }
  if (kind === 'equipment') {
    const item = entry as EquipmentDefinition;
    const users = content.profiles.filter(profile => profile.loadout?.some(row => row.equipmentId === item.id));
    return <aside className="lib-summary" aria-label="Item summary">
      <dl><Row label="Points" value={item.cost} /><Row label="Slot" value={item.slot ? `${item.slot} (${item.slotCost})` : 'None'} />{item.weapon && <Row label="Damage" value={item.weapon.damage} />}<Row label="Used by" value={plural(users.length, 'unit')} /></dl>
    </aside>;
  }
  if (kind === 'factions') {
    const faction = entry as FactionDefinition;
    return <aside className="lib-summary" aria-label="Faction summary">
      <div className="lib-chip"><i style={{ background: faction.color }} aria-hidden="true" /><b>{faction.name || 'Unnamed faction'}</b></div>
      <dl><Row label="Units" value={content.profiles.filter(profile => profile.factionId === faction.id).length} /><Row label="Teams" value={content.teams.filter(team => team.factionId === faction.id).length} /></dl>
    </aside>;
  }
  const stat = entry as StatDefinition;
  return <aside className="lib-summary" aria-label="Stat summary">
    <dl><Row label="Range" value={`${stat.min} to ${stat.max}`} /><Row label="Units" value={content.profiles.length} /><Row label="Items that modify it" value={(content.equipment ?? []).filter(item => item.statModifiers[stat.id]).length} /></dl>
  </aside>;
}
