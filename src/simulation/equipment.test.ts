import {describe, expect, it} from 'vitest';
import {
 createDefaultLibrary,
 instantiateTeam,
 profileCost,
 profileStatBonuses,
 validateContentDocument,
 type GameLibrary,
} from './content';

function fixture(): GameLibrary {
 const library = createDefaultLibrary();
 library.id = 'library.equipment-test';
 library.name = 'Equipment test system';
 library.stats.push(
  {id: 'power', name: 'Power', min: -10, max: 20},
  {id: 'speed', name: 'Speed', min: 0, max: 10},
 );
 library.equipment = [
  {
   id: 'rifle',
   name: 'Rifle',
   kind: 'weapon',
   slot: 'weapon',
   slotCost: 1,
   cost: 5,
   requiredTags: ['soldier'],
   statModifiers: {power: 2},
   notes: 'A configurable example weapon.',
  },
  {
   id: 'plate',
   name: 'Plate',
   kind: 'armor',
   slot: 'armor',
   slotCost: 1,
   cost: 10,
   requiredTags: [],
   statModifiers: {power: -1},
   notes: '',
  },
 ];
 library.profiles.push({
  id: 'soldier',
  name: 'Soldier',
  stats: {power: 3, speed: 4},
  baseDiameter: 1,
  silhouette: 1,
  color: '#69d5ff',
  tags: ['soldier'],
  slots: {weapon: 2, armor: 1},
  loadout: [{equipmentId: 'rifle', quantity: 2}, {equipmentId: 'plate', quantity: 1}],
  baseCost: 10,
 });
 library.teams.push({id: 'blue', name: 'Blue team', units: [{profileId: 'soldier', quantity: 2}]});
 return library;
}

describe('equipment content definitions', () => {
 it('keeps legacy v1 documents unchanged when optional equipment fields are absent', () => {
  const library = createDefaultLibrary();
  library.stats.push({id: 'speed', name: 'Speed', min: 0, max: 10});
  library.profiles.push({id: 'scout', name: 'Scout', stats: {speed: 2}, baseDiameter: 1, silhouette: 1, color: '#69d5ff'});
  library.teams.push({id: 'blue', name: 'Blue', units: [{profileId: 'scout', quantity: 1}]});

  const restored = validateContentDocument(JSON.parse(JSON.stringify(library)) as unknown);
  expect(restored).toEqual(library);
  expect(Object.prototype.hasOwnProperty.call(restored, 'equipment')).toBe(false);
  expect(Object.prototype.hasOwnProperty.call(restored.profiles[0], 'loadout')).toBe(false);
 });

 it('validates equipment references, tags, cumulative slots and global IDs', () => {
  const valid = fixture();
  expect(validateContentDocument(valid)).toEqual(valid);

  const overflow = fixture();
  overflow.profiles[0].loadout?.push({equipmentId: 'rifle', quantity: 1});
  expect(() => validateContentDocument(overflow)).toThrow(/slot/);

  const missingCapacity = fixture();
  missingCapacity.profiles[0].slots = {armor: 1};
  expect(() => validateContentDocument(missingCapacity)).toThrow(/missing slot capacity/);

  const missingTag = fixture();
  missingTag.profiles[0].tags = [];
  expect(() => validateContentDocument(missingTag)).toThrow(/requires missing profile tag/);

  const missingEquipment = fixture();
  missingEquipment.profiles[0].loadout = [{equipmentId: 'deleted', quantity: 1}];
  expect(() => validateContentDocument(missingEquipment)).toThrow(/missing equipment/);

  const duplicate = fixture();
  duplicate.equipment?.push({...duplicate.equipment[0], id: 'power'});
  expect(() => validateContentDocument(duplicate)).toThrow(/duplicate id/);
 });

 it('accepts signed finite stat modifiers and computes quantity-aware bonuses and costs', () => {
  const library = fixture();
  const profile = library.profiles[0];
  expect(profileStatBonuses(library, profile)).toEqual({power: 3});
  expect(profileStatBonuses(library, profile.id)).toEqual({power: 3});
  expect(profileCost(library, profile)).toBe(30);
  expect(profileCost(library, profile.id)).toBe(30);

  const nonFinite = fixture();
  nonFinite.equipment![0].statModifiers.power = Number.NaN;
  expect(() => validateContentDocument(nonFinite)).toThrow(/finite number/);

  const negativeCost = fixture();
  negativeCost.equipment![0].cost = -1;
  expect(() => validateContentDocument(negativeCost)).toThrow(/greater than or equal to zero/);
 });

 it('keeps live instance base stats and deeply clones profile loadout fields', () => {
  const library = fixture();
  const instances = instantiateTeam(library, 'blue');
  expect(instances).toHaveLength(2);
  expect(instances[0].stats).toEqual({power: 3, speed: 4});
  expect(instances[0].profileSnapshot.loadout).toEqual([{equipmentId: 'rifle', quantity: 2}, {equipmentId: 'plate', quantity: 1}]);

  instances[0].stats.power = 99;
  instances[0].profileSnapshot.tags?.push('changed');
  instances[0].profileSnapshot.slots!.weapon = 99;
  instances[0].profileSnapshot.loadout![0].quantity = 99;
  instances[0].profileSnapshot.baseCost = 999;

  expect(instances[1].stats.power).toBe(3);
  expect(instances[1].profileSnapshot.tags).toEqual(['soldier']);
  expect(instances[1].profileSnapshot.slots).toEqual({weapon: 2, armor: 1});
  expect(instances[1].profileSnapshot.loadout?.[0].quantity).toBe(2);
  expect(instances[1].profileSnapshot.baseCost).toBe(10);
  expect(library.profiles[0].stats.power).toBe(3);
  expect(library.profiles[0].slots?.weapon).toBe(2);
 });

 it('requires positive bounded loadout quantities', () => {
  const zero = fixture();
  zero.profiles[0].loadout![0].quantity = 0;
  expect(() => validateContentDocument(zero)).toThrow(/greater than or equal to 1/);

  const fractional = fixture();
  fractional.profiles[0].loadout![0].quantity = 1.5;
  expect(() => validateContentDocument(fractional)).toThrow(/integer/);

  const tooLarge = fixture();
  tooLarge.profiles[0].loadout![0].quantity = 10_001;
  expect(() => validateContentDocument(tooLarge)).toThrow(/cannot exceed/);
 });
});
