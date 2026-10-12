import {describe, expect, it} from 'vitest';
import {validateAdvanced} from './advancedValidation';
import {defaultMechanic, mechanicSpec, referenceMechanics} from './mechanics';

describe('advanced check contracts', () => {
 it('deeply clones a valid definition and resolves rule stat references', () => {
  const source = {
   faces: [-2, 6],
   selection: {mode: 'keep_highest', count: 1},
   rules: [{id: 'hit', name: 'Hit', trigger: 'success', priority: 1, stacking: 'once', conditions: [{source: 'actor', key: 'aim', op: '>=', value: 2}], costs: [{target: 'actor', key: 'ap', amount: 1}], effects: [{target: 'target', operation: 'status', key: 'Marked', value: 1, duration: 2}] }],
  } as const;
  const checked = validateAdvanced(source, ['aim', 'ap']);
  expect(checked).toEqual(source);
  expect(checked).not.toBe(source);
  expect(checked.rules).not.toBe(source.rules);
 });

 it('rejects unknown keys, malformed operations, unsafe limits and missing stat references', () => {
  expect(() => validateAdvanced({faces: [1, 2], extra: true})).toThrow(/unsupported key/);
  expect(() => validateAdvanced({faces: [1, 2], rules: [{id: 'x', name: 'X', trigger: 'always', priority: 0, stacking: 'stack', conditions: [], costs: [], effects: [{target: 'actor', operation: 'multiply', key: 'aim', value: 1, duration: null}]}]})).toThrow(/unsupported operation/);
  expect(() => validateAdvanced({faces: [1, 2], selection: {mode: 'keep_highest', count: 201}})).toThrow(/whole number/);
  expect(() => validateAdvanced({faces: [1, 2], rules: [{id: 'x', name: 'X', trigger: 'always', priority: 0, stacking: 'stack', conditions: [{source: 'actor', key: 'deleted', op: '>=', value: 0}], costs: [], effects: []}]}, ['aim'])).toThrow(/missing stat/);
  expect(() => validateAdvanced({faces: [1, 2], rules: [{id: 'x', name: 'X', trigger: 'always', priority: 0, stacking: 'stack', conditions: [], costs: [{target: 'actor', key: 'ap', amount: 1}], effects: []}]}, ['aim'])).toThrow(/missing stat/);
  expect(() => validateAdvanced({faces: [1, 2], rules: [{id: 'x', name: 'X', trigger: 'always', priority: 0, stacking: 'stack', conditions: [], costs: [], effects: [{target: 'actor', operation: 'status', key: 'Marked', value: -1, duration: null}]}]})).toThrow(/nonnegative/);
  expect(() => validateAdvanced({faces: [1, 2], rules: [{id: 'x', name: 'X', trigger: 'always', priority: 0, stacking: 'stack', conditions: [], costs: [], effects: [{target: 'actor', operation: 'status', key: 'Marked', value: 1, duration: 2147483648}]}]})).toThrow(/whole number/);
 });

 it('accepts selection counts through the engine limit', () => {
  expect(validateAdvanced({faces: [1, 2], selection: {mode: 'keep_highest', count: 200}}).selection?.count).toBe(200);
 });

 it('validates generic bundled modifiers and stat conditions', () => {
  const source = {modifiers: [{id: 'aim', name: 'Steady aim', enabled: true,
   conditions: [{source: 'actor', key: 'aim', op: '>=', value: 3}],
   effects: [{type: 'roll_modifier', amount: 1}, {type: 'explode', op: '==', value: 6, limit: 2}]}]};
  expect(validateAdvanced(source, ['aim'])).toEqual(source);
  expect(() => validateAdvanced(source, ['movement'])).toThrow(/missing stat/);
  expect(() => validateAdvanced({modifiers: [{...source.modifiers[0], effects: []}]})).toThrow(/1 to 8 effects/);
  expect(() => validateAdvanced({modifiers: [{...source.modifiers[0], effects: [{type: 'dice_count', amount: 0.5}]}]})).toThrow(/whole number/);
  expect(() => validateAdvanced({modifiers: [{...source.modifiers[0], effects: [{type: 'roll_subtract', amount: -1}]}]})).toThrow(/zero or greater/);
 });

 it('leaves legacy specs unchanged and exposes stable reference IDs', () => {
  const legacy = defaultMechanic();
  const spec = mechanicSpec(legacy);
  expect(spec).not.toHaveProperty('advanced');
  expect(referenceMechanics().map(mechanic => mechanic.id)).toEqual(['reference.sum-rollover', 'reference.success-pool', 'reference.opposed', 'reference.roll-under']);
 });

 it('maps automatic lowest/highest face rules to natural die overrides', () => {
  const mechanic = defaultMechanic();
  mechanic.sides = 20; mechanic.target = 15;
  mechanic.autoFailLowest = true; mechanic.autoPassHighest = true;
  expect(mechanicSpec(mechanic)).toMatchObject({dice:{mode:'single',count:1,sides:20},natural:{fail:1,success:20}});
  mechanic.count = 2;
  expect(() => mechanicSpec(mechanic)).toThrow(/one standard die/);
 });
});
