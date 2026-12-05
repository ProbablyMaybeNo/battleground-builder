import {describe, expect, it} from 'vitest';
import type {Mechanic} from '../simulation/mechanics';
import {mechanicEditChangesEstimate} from './mechanicsEstimate';

describe('mechanicEditChangesEstimate', () => {
 it('treats rule edits as changes to the estimated odds', () => {
  const patches: Partial<Mechanic>[] = [
   {sides: 8},
   {count: 3},
   {mode: 'keep_lowest'},
   {goal: '<='},
   {modifier: 7},
   {target: 4},
   {poolThreshold: 5},
   {defenderSides: 8},
   {defenderCount: 2},
   {defenderModifier: 1},
   {ties: 'attacker'},
   {rerollOnes: true},
   {explodeMax: true},
   {autoFailLowest: true},
   {autoPassHighest: true},
   {bindings: []},
   {advanced: {}},
   {name: 'Still a rule edit', modifier: 7},
  ];
  for (const patch of patches) expect(mechanicEditChangesEstimate(patch), JSON.stringify(patch)).toBe(true);
 });

 it('keeps the estimate when only the name or id changes', () => {
  expect(mechanicEditChangesEstimate({name: 'Renamed check'})).toBe(false);
  expect(mechanicEditChangesEstimate({id: 'new-id'})).toBe(false);
  expect(mechanicEditChangesEstimate({})).toBe(false);
 });
});
