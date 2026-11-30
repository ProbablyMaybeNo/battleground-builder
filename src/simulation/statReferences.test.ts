import {describe, expect, it} from 'vitest';
import {createDefaultLibrary, type EquipmentDefinition, type GameLibrary} from './content';
import {parseContentJSON, validateContentDocument} from './contentStorage';
import {defaultMechanic} from './mechanics';
import {applySavedStat, resolveProfileStats, STAT_IN_USE_MESSAGE, statUseRefusal} from './statReferences';

const newStat = {id: 'grit', name: 'New stat', min: 0, max: 10};

function libraryWithProfile(): GameLibrary {
 const library = createDefaultLibrary();
 library.id = 'library.stat-delete';
 library.name = 'Stat delete library';
 library.stats.push({id: 'speed', name: 'Move', min: 0, max: 10});
 library.profiles.push({
  id: 'scout',
  name: 'Scout',
  stats: {speed: 6},
  baseDiameter: 1,
  silhouette: 1,
  color: '#69d5ff',
 });
 return library;
}

function weapon(check: EquipmentDefinition['weapon']): EquipmentDefinition {
 return {
  id: 'rifle',
  name: 'Rifle',
  kind: 'weapon',
  slot: '',
  slotCost: 0,
  cost: 0,
  requiredTags: [],
  statModifiers: {},
  notes: '',
  weapon: check,
 };
}

describe('unused stat delete', () => {
 it('creates and deletes an unused stat on a library that already has profiles', () => {
  const library = libraryWithProfile();
  const saved = applySavedStat(library, newStat, true);

  expect(saved.stats.map(stat => stat.name)).toContain('New stat');
  expect(saved.profiles[0].stats).toEqual({speed: 6});
  expect(Object.prototype.hasOwnProperty.call(saved.profiles[0].stats, 'grit')).toBe(false);
  expect(statUseRefusal(saved, 'grit')).toBeNull();

  const removed = {...saved, stats: saved.stats.filter(stat => stat.id !== 'grit')};
  expect(removed.stats.map(stat => stat.id)).toEqual(['speed']);
  expect(removed.profiles[0].stats).toEqual({speed: 6});
 });

 it('resolves a missing stat to its minimum without writing that key onto the profile', () => {
  const library = applySavedStat(libraryWithProfile(), {id: 'health', name: 'Health', min: 1, max: 10}, true);
  const stored = library.profiles[0].stats;
  expect(resolveProfileStats(stored, library.stats)).toEqual({speed: 6, health: 1});
  expect(stored).toEqual({speed: 6});
  expect(statUseRefusal(library, 'health')).toBeNull();
 });

 it('does not persist a missing stat as its minimum on save or import', () => {
  const saved = applySavedStat(libraryWithProfile(), newStat, true);
  const persisted = validateContentDocument(saved);
  const imported = parseContentJSON(JSON.stringify(saved));

  expect(persisted.profiles[0].stats).toEqual({speed: 6});
  expect(imported.profiles[0].stats).toEqual({speed: 6});
 });

 it('still refuses when a profile stores the stat, including the minimum', () => {
  const saved = applySavedStat(libraryWithProfile(), newStat, true);
  saved.profiles[0].stats.grit = 0;

  expect(statUseRefusal(saved, 'grit')).toBe(STAT_IN_USE_MESSAGE);
  expect(saved.stats.some(stat => stat.id === 'grit')).toBe(true);
 });

 it('still refuses when equipment or a weapon check references the stat', () => {
  const saved = applySavedStat(libraryWithProfile(), newStat, true);
  saved.equipment = [{...weapon(undefined), statModifiers: {grit: 1}}];
  expect(statUseRefusal(saved, 'grit')).toBe(STAT_IN_USE_MESSAGE);

  const bound = defaultMechanic();
  bound.bindings = [{source: 'actor', statId: 'grit', applyTo: 'modifier', multiplier: 1}];
  saved.equipment = [weapon({check: bound, rangeBands: [{name: 'Near', min: 0, max: 12, modifier: 0}], damage: 1, penetration: 0, ammunition: null, targetShape: 'single', areaSize: 0})];
  expect(statUseRefusal(saved, 'grit')).toBe(STAT_IN_USE_MESSAGE);

  const ruled = defaultMechanic();
  ruled.advanced = {rules: [{id: 'spend', name: 'Spend', trigger: 'always', priority: 0, stacking: 'stack', conditions: [{source: 'actor', key: 'grit', op: '>=', value: 1}], costs: [], effects: []}]};
  saved.equipment = [weapon({check: ruled, rangeBands: [{name: 'Near', min: 0, max: 12, modifier: 0}], damage: 1, penetration: 0, ammunition: null, targetShape: 'single', areaSize: 0})];
  expect(statUseRefusal(saved, 'grit')).toBe(STAT_IN_USE_MESSAGE);
 });

 it('does not treat a status-effect key as a stat use', () => {
  const saved = applySavedStat(libraryWithProfile(), newStat, true);
  const ruled = defaultMechanic();
  ruled.advanced = {rules: [{id: 'mark', name: 'Mark', trigger: 'success', priority: 0, stacking: 'once', conditions: [], costs: [], effects: [{target: 'target', operation: 'status', key: 'grit', value: 1, duration: 1}]}]};
  saved.equipment = [weapon({check: ruled, rangeBands: [{name: 'Near', min: 0, max: 12, modifier: 0}], damage: 1, penetration: 0, ammunition: null, targetShape: 'single', areaSize: 0})];

  expect(statUseRefusal(saved, 'grit')).toBeNull();
 });

 it('keeps an edited stat definition from rewriting profile values', () => {
  const library = libraryWithProfile();
  const edited = applySavedStat(library, {id: 'speed', name: 'Movement', min: 0, max: 12}, false);

  expect(edited.stats[0]).toEqual({id: 'speed', name: 'Movement', min: 0, max: 12});
  expect(edited.profiles[0].stats).toEqual({speed: 6});
 });
});
