import {describe, expect, it} from 'vitest';
import {
 createDefaultLibrary,
 instantiateTeam,
 rosterSummary,
 validateContentDocument,
 type GameLibrary,
} from './content';

const check = {
 schema: 'nexus.mechanic' as const,
 version: 1 as const,
 id: 'aim-check',
 name: 'Aim check',
 sides: 6,
 count: 1,
 mode: 'sum' as const,
 modifier: 0,
 goal: '>=' as const,
 target: 4,
 poolThreshold: 4,
 defenderSides: 6,
 defenderCount: 1,
 defenderModifier: 0,
 ties: 'defender' as const,
 rerollOnes: false,
 explodeMax: false,
 bindings: [{source: 'actor' as const, statId: 'aim', applyTo: 'modifier' as const, multiplier: 1}],
};

function fixture(): GameLibrary {
 const library = createDefaultLibrary();
 library.id = 'batch1';
 library.name = 'Batch 1';
 library.stats.push({id: 'aim', name: 'Aim', min: 0, max: 10});
 library.factions = [{id: 'red', name: 'Red', color: '#ff3344'}, {id: 'blue', name: 'Blue', color: '#3366ff'}];
 library.equipment = [{
  id: 'rifle', name: 'Rifle', kind: 'weapon', slot: '', slotCost: 0, cost: 15,
  requiredTags: [], statModifiers: {}, notes: '', tags: ['ranged'],
  weapon: {
   check: structuredClone(check), rangeBands: [{name: 'near', min: 0, max: 12, modifier: 1}, {name: 'far', min: 12, max: 24, modifier: -1}],
   damage: 3, penetration: 1, ammunition: 5, targetShape: 'single', areaSize: 0,
  },
 }];
 library.profiles.push({id: 'scout', name: 'Scout', stats: {aim: 3}, baseDiameter: 1, silhouette: 1,
  color: '#ffffff', factionId: 'red', baseShape: 'rectangle', baseDepth: 0.75, facing: 359,
  tags: ['ranged'], baseCost: 10, loadout: [{equipmentId: 'rifle', quantity: 1}]});
 library.teams.push({id: 'red-team', name: 'Red Team', factionId: 'red', pointLimit: 20,
  squads: [{id: 'alpha', name: 'Alpha', coherency: 3}], units: [{profileId: 'scout', quantity: 1, squadId: 'alpha'}]});
 return library;
}

describe('batch 1 content contracts', () => {
 it('keeps legacy optional fields absent after migration', () => {
  const library = createDefaultLibrary();
  library.stats.push({id: 'speed', name: 'Speed', min: 0, max: 10});
  library.profiles.push({id: 'scout', name: 'Scout', stats: {speed: 2}, baseDiameter: 1, silhouette: 1, color: '#69d5ff'});
  library.teams.push({id: 'blue', name: 'Blue', units: [{profileId: 'scout', quantity: 1}]});
  const checked = validateContentDocument(JSON.parse(JSON.stringify(library)) as unknown);
  expect(checked).toEqual(library);
  expect(checked.factions).toBeUndefined();
  expect(checked.profiles[0].baseShape).toBeUndefined();
 });

 it('validates and deeply clones factions, model geometry, squads and captured checks', () => {
  const library = fixture();
  const checked = validateContentDocument(library);
  const instances = instantiateTeam(checked, 'red-team');
  expect(instances[0]).toMatchObject({color: '#ffffff', baseShape: 'rectangle', baseDepth: 0.75, facing: 359, squadId: 'alpha'});
  expect(instances[0].profileSnapshot.color).toBe('#ffffff');
  expect(instances[0].profileSnapshot).not.toBe(checked.profiles[0]);
  expect(checked.equipment?.[0].weapon?.check).not.toBe(check);
  checked.equipment![0].weapon!.check!.bindings![0].multiplier = 99;
  expect(check.bindings[0].multiplier).toBe(1);
 });

 it('allows contiguous range boundaries and rejects overlaps or non-weapons with weapon details', () => {
  expect(() => validateContentDocument(fixture())).not.toThrow();
  const overlap = fixture();
  overlap.equipment![0].weapon!.rangeBands[1].min = 11;
  expect(() => validateContentDocument(overlap)).toThrow(/overlaps/);
  const wrongKind = fixture();
  wrongKind.equipment![0].kind = 'equipment';
  expect(() => validateContentDocument(wrongKind)).toThrow(/only allowed.*kind weapon/);
  const invalidArea = fixture();
  invalidArea.equipment![0].weapon!.targetShape = 'cone';
  expect(() => validateContentDocument(invalidArea)).toThrow(/areaSize/);
  const invalidAngle = fixture();
  invalidAngle.equipment![0].weapon!.coneAngle = 181;
  expect(() => validateContentDocument(invalidAngle)).toThrow(/coneAngle/);
 });

 it('rejects invalid faction, squad, facing, shape and weapon check references', () => {
  const missingFaction = fixture();
  missingFaction.profiles[0].factionId = 'deleted';
  expect(() => validateContentDocument(missingFaction)).toThrow(/missing faction/);
  const missingSquad = fixture();
  missingSquad.teams[0].units[0].squadId = 'deleted';
  expect(() => validateContentDocument(missingSquad)).toThrow(/missing squad/);
  const invalidFacing = fixture();
  invalidFacing.profiles[0].facing = 360;
  expect(() => validateContentDocument(invalidFacing)).toThrow(/less than 360/);
  const invalidBinding = fixture();
  invalidBinding.equipment![0].weapon!.check!.bindings![0].statId = 'deleted';
  expect(() => validateContentDocument(invalidBinding)).toThrow(/missing stat/);
 });

 it('reports point budget and faction diagnostics without making them save-blocking', () => {
  const library = fixture();
  const summary = rosterSummary(library, 'red-team');
  expect(summary).toEqual({points: 25, modelCount: 1, errors: ['Roster exceeds point limit (25 > 20).']});
  library.teams[0].factionId = 'blue';
  const mismatch = rosterSummary(library, library.teams[0]);
  expect(mismatch.errors.some(error => error.includes('does not match roster faction'))).toBe(true);
 });
});


it('rejects non-finite aggregate roster costs before deployment',()=>{
 const library=fixture();library.profiles[0].baseCost=1e308;library.teams[0].units[0].quantity=2;
 expect(rosterSummary(library,library.teams[0]).errors).toContain('Roster point total must be finite.');
});
