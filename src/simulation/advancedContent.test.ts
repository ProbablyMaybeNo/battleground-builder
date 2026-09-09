import {describe, expect, it} from 'vitest';
import {createDefaultLibrary, parseLibrary, serializeLibrary, validateContentDocument, type GameLibrary} from './content';

function fixture(): GameLibrary {
 const library = createDefaultLibrary();
 library.stats.push({id: 'aim', name: 'Aim', min: 0, max: 10}, {id: 'hp', name: 'Health', min: 0, max: 20});
 library.equipment = [{
  id: 'rifle', name: 'Rifle', kind: 'weapon', slot: '', slotCost: 0, cost: 1, requiredTags: [], statModifiers: {}, notes: '',
  weapon: {check: {
   schema: 'nexus.mechanic', version: 1, id: 'aim-check', name: 'Aim', sides: 6, count: 1, mode: 'sum', modifier: 0, goal: '>=', target: 4, poolThreshold: 4,
   defenderSides: 6, defenderCount: 1, defenderModifier: 0, ties: 'defender', rerollOnes: false, explodeMax: false,
   advanced: {faces: [-1, 6], rules: [{id: 'mark', name: 'Mark', trigger: 'success', priority: 0, stacking: 'once', conditions: [{source: 'actor', key: 'aim', op: '>=', value: 1}], costs: [], effects: [{target: 'target', operation: 'status', key: 'Marked', value: 1, duration: 2}]}]},
  }, rangeBands: [{name: 'near', min: 0, max: 10, modifier: 0}], damage: 1, penetration: 0, ammunition: null, targetShape: 'single', areaSize: 0},
 }];
 library.profiles.push({id: 'scout', name: 'Scout', stats: {aim: 2, hp: 10}, baseDiameter: 1, silhouette: 1, color: '#69d5ff', loadout: [{equipmentId: 'rifle', quantity: 1}]});
 library.teams.push({id: 'blue', name: 'Blue', units: [{profileId: 'scout', quantity: 1}]});
 return library;
}

describe('advanced content snapshots', () => {
 it('round-trips a captured weapon mechanic including rules and custom faces', () => {
  const checked = validateContentDocument(fixture());
  const restored = parseLibrary(serializeLibrary(checked));
  const mechanic = restored.equipment?.[0].weapon?.check;
  expect(mechanic?.advanced?.faces).toEqual([-1, 6]);
  expect(mechanic?.advanced?.rules?.[0].effects[0].key).toBe('Marked');
 });
});

