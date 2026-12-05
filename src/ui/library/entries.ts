/** Creating, copying, summarising and removing Library entries. */
import { rosterSummary, type ContentDocument, type EquipmentDefinition, type FactionDefinition, type StatDefinition, type Team, type UnitProfile } from '../../simulation/content';
import { presetColor } from '../../simulation/rosterIdentity';
import { plural } from './format';
import { COLLECTION, entriesOf, withEntry, type Entry, type EntryKind } from './validation';

const MAX_NAME = 200;
const id = (prefix: string) => `${prefix}-${crypto.randomUUID()}`;
const PREFIX: Record<EntryKind, string> = { stats: 'stat', factions: 'faction', equipment: 'equipment', units: 'unit', teams: 'team' };

export function newEntry(content: ContentDocument, kind: EntryKind): Entry {
  const base = { id: id(PREFIX[kind]) };
  if (kind === 'stats') return { ...base, name: 'New stat', min: 0, max: 10 } satisfies StatDefinition;
  if (kind === 'factions') return { ...base, name: 'New faction', color: '#68e8ee' } satisfies FactionDefinition;
  if (kind === 'equipment') return { ...base, name: 'New equipment', kind: 'equipment', slot: '', slotCost: 0, cost: 0, requiredTags: [], statModifiers: {}, notes: '' } satisfies EquipmentDefinition;
  if (kind === 'units') return { ...base, name: 'New unit profile', stats: Object.fromEntries(content.stats.map(stat => [stat.id, stat.min])), baseDiameter: 1, silhouette: 1, color: '#68e8ee', tags: [], slots: {}, loadout: [], baseCost: 0, baseShape: 'circle', facing: 0 } satisfies UnitProfile;
  return { ...base, name: 'New team', units: [], squads: [], color: presetColor(content.teams.length) } satisfies Team;
}

function copyName(name: string, existing: Iterable<string>): string {
  const names = new Set(existing);
  const candidate = (suffix: string) => `${name.slice(0, MAX_NAME - suffix.length)}${suffix}`;
  let result = candidate(' Copy');
  for (let number = 2; names.has(result); number += 1) result = candidate(` Copy ${number}`);
  return result;
}

export function duplicateEntry(content: ContentDocument, kind: EntryKind, source: Entry): { next: ContentDocument; copy: Entry } {
  const copy = structuredClone(source);
  copy.id = id(PREFIX[kind]);
  copy.name = copyName(source.name, entriesOf(content, kind).map(entry => entry.name));
  if (kind === 'teams') {
    const team = copy as Team;
    const squadIds = new Map((team.squads ?? []).map(squad => [squad.id, id('squad')]));
    team.squads = team.squads?.map(squad => ({ ...squad, id: squadIds.get(squad.id)! }));
    team.units = team.units.map(member => member.squadId ? { ...member, squadId: squadIds.get(member.squadId) } : member);
    team.color = presetColor(content.teams.length);
  }
  return { next: withEntry(content, kind, copy), copy };
}

/** Either the library without the entry, or why it cannot be removed. */
export function removeEntry(content: ContentDocument, kind: EntryKind, entryId: string): { next: ContentDocument } | { reason: string } {
  if (kind === 'stats') {
    const usedByCheck = content.equipment?.some(item => {
      const check = item.weapon?.check;
      return check?.bindings?.some(binding => binding.statId === entryId) || check?.advanced?.rules?.some(rule =>
        rule.conditions.some(condition => (condition.source === 'actor' || condition.source === 'target') && condition.key === entryId) ||
        rule.costs.some(cost => cost.key === entryId) || rule.effects.some(effect => effect.operation !== 'status' && effect.key === entryId));
    });
    if (content.profiles.some(profile => Object.hasOwn(profile.stats, entryId)) || content.equipment?.some(item => Object.hasOwn(item.statModifiers, entryId)) || usedByCheck) return { reason: 'This stat is used by a profile, equipment item, or weapon check. Remove those references first.' };
  }
  if (kind === 'factions' && (content.profiles.some(profile => profile.factionId === entryId) || content.teams.some(team => team.factionId === entryId))) return { reason: 'This faction is used by a unit or team. Remove those references first.' };
  if (kind === 'units' && content.teams.some(team => team.units.some(member => member.profileId === entryId))) return { reason: 'This unit profile is used by a team. Remove it from the team first.' };
  if (kind === 'equipment' && content.profiles.some(profile => profile.loadout?.some(entry => entry.equipmentId === entryId))) return { reason: 'This equipment is used by a unit profile. Remove it from the loadout first.' };
  return { next: { ...content, [COLLECTION[kind]]: entriesOf(content, kind).filter(entry => entry.id !== entryId) } as ContentDocument };
}

export function rowMeta(content: ContentDocument, kind: EntryKind, entry: Entry): string {
  if (kind === 'stats') return `${(entry as StatDefinition).min}–${(entry as StatDefinition).max}`;
  if (kind === 'factions') return `Label colour ${(entry as FactionDefinition).color}`;
  if (kind === 'equipment') return `${(entry as EquipmentDefinition).kind} · ${(entry as EquipmentDefinition).cost} pts`;
  if (kind === 'units') {
    const unit = entry as UnitProfile;
    const items = (unit.loadout ?? []).map(row => content.equipment?.find(item => item.id === row.equipmentId)?.name).filter(Boolean).join(', ');
    return `${unit.baseCost ?? 0} pts${items ? ` · ${items}` : ''}`;
  }
  const team = entry as Team;
  const summary = rosterSummary(content, team);
  return `${plural(summary.modelCount, 'model')} · ${summary.points} pts`;
}
