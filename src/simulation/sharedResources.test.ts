import { describe, expect, it } from 'vitest';
import {
  applyRecoveryBoundary,
  applyResourceEffect,
  createSharedResourceState,
  payCombinedResources,
  quoteCombinedPayment,
  type CombinedPayment,
  type RecoveryRule,
  type ResourceActor,
  type SharedPoolDefinition,
} from './sharedResources';

const blueOne: ResourceActor = { unitId: 'blue-1', teamId: 'blue', squadIds: ['blue-alpha'] };
const blueTwo: ResourceActor = { unitId: 'blue-2', teamId: 'blue', squadIds: ['blue-alpha'] };
const redOne: ResourceActor = { unitId: 'red-1', teamId: 'red', squadIds: ['red-alpha'] };

const definitions: SharedPoolDefinition[] = [
  { id: 'blue-command', name: 'Command', scope: 'team', ownerId: 'blue', initial: 5, capacity: 8, spendPolicy: 'owner_members' },
  { id: 'blue-supply', name: 'Supply', scope: 'squad', ownerId: 'blue-alpha', initial: 3, capacity: 4, spendPolicy: 'owner_members' },
  { id: 'red-command', name: 'Command', scope: 'team', ownerId: 'red', initial: 2, capacity: 8, spendPolicy: 'owner_members' },
];

function state() {
  return createSharedResourceState(definitions, { 'blue-1': 2, 'blue-2': 2, 'red-1': 2 }, {
    'blue-1': { focus: { balance: 4, minimum: 1, capacity: 6 } },
    'blue-2': { focus: { balance: 3, minimum: 1, capacity: 6 } },
    'red-1': { focus: { balance: 3, minimum: 0, capacity: 6 } },
  });
}

const combined = (id: string, actor = blueOne): CombinedPayment => ({
  id, actor, actionPoints: 1,
  unitCosts: [{ resourceId: 'focus', amount: 2 }],
  sharedCosts: [{ poolId: 'blue-command', amount: 2 }],
});

describe('Batch 14 shared resources', () => {
  it('lets two teammates spend one pool and records exact atomic payments', () => {
    const initial = state();
    const first = payCombinedResources(initial, combined('pay-1', blueOne));
    const second = payCombinedResources(first, { ...combined('pay-2', blueTwo), unitCosts: [{ resourceId: 'focus', amount: 1 }] });
    expect(initial.pools['blue-command'].balance).toBe(5);
    expect(second.pools['blue-command'].balance).toBe(1);
    expect(second.actionPoints).toMatchObject({ 'blue-1': 1, 'blue-2': 1 });
    expect(second.unitResources['blue-1'].focus.balance).toBe(2);
    expect(second.events.filter(item => item.type === 'payment')).toHaveLength(2);
    expect(payCombinedResources(second, combined('pay-2', blueTwo))).toEqual(second);
  });

  it('explains insufficiency and leaves every balance unchanged when one combined cost fails', () => {
    const initial = state();
    const unaffordable = { ...combined('too-much'), sharedCosts: [{ poolId: 'blue-command', amount: 6 }] };
    expect(quoteCombinedPayment(initial, unaffordable)).toEqual({ affordable: false, reasons: ['Needs 6 Command; 5 available.'] });
    expect(() => payCombinedResources(initial, unaffordable)).toThrow(/Cannot pay combined/);
    expect(initial).toEqual(state());

    const unauthorized = combined('red-spend', redOne);
    expect(quoteCombinedPayment(initial, unauthorized).reasons.join(' ')).toMatch(/cannot spend Command/);
  });

  it('applies bounded grants, drains, and transfers with ownership checks', () => {
    let current = state();
    current = applyResourceEffect(current, { id: 'grant', type: 'grant', target: { kind: 'shared', poolId: 'blue-command' }, amount: 10, bound: 'clamp', actor: blueOne });
    expect(current.pools['blue-command'].balance).toBe(8);
    current = applyResourceEffect(current, { id: 'drain', type: 'drain', target: { kind: 'unit', unitId: 'blue-1', resourceId: 'focus' }, amount: 10, bound: 'clamp', actor: blueOne });
    expect(current.unitResources['blue-1'].focus.balance).toBe(1);
    current = applyResourceEffect(current, { id: 'transfer', type: 'transfer', source: { kind: 'shared', poolId: 'blue-command' }, target: { kind: 'shared', poolId: 'blue-supply' }, amount: 2, bound: 'clamp', actor: blueOne, allowCrossOwner: true });
    expect(current.pools['blue-command'].balance).toBe(7);
    expect(current.pools['blue-supply'].balance).toBe(4);
    expect(() => applyResourceEffect(current, { id: 'steal', type: 'drain', target: { kind: 'shared', poolId: 'blue-command' }, amount: 1, bound: 'reject', actor: redOne })).toThrow(/not authorized/);
  });

  it('recovers once per activation/team/rest boundary with use and cooldown limits', () => {
    const rules: RecoveryRule[] = [
      { id: 'team-command', target: { kind: 'shared', poolId: 'blue-command' }, amount: 2, cap: 7, boundary: 'team_turn_start' },
      { id: 'rest-focus', target: { kind: 'unit', unitId: 'blue-1', resourceId: 'focus' }, amount: 2, cap: 5, boundary: 'rest', usesPerBattle: 2, cooldownBoundaries: 1 },
    ];
    let current = payCombinedResources(state(), combined('spend'));
    current = applyRecoveryBoundary(current, rules, { type: 'team_turn_start', key: 'round-2-blue', ordinal: 2, actor: blueOne });
    expect(current.pools['blue-command'].balance).toBe(5);
    const duplicate = applyRecoveryBoundary(current, rules, { type: 'team_turn_start', key: 'round-2-blue', ordinal: 2, actor: blueOne });
    expect(duplicate).toEqual(current);

    current = applyRecoveryBoundary(current, rules, { type: 'rest', key: 'rest-1', ordinal: 1, actor: blueOne });
    expect(current.unitResources['blue-1'].focus.balance).toBe(4);
    current = applyRecoveryBoundary(current, rules, { type: 'rest', key: 'rest-2', ordinal: 2, actor: blueOne });
    expect(current.unitResources['blue-1'].focus.balance).toBe(4);
    current = applyRecoveryBoundary(current, rules, { type: 'rest', key: 'rest-3', ordinal: 3, actor: blueOne });
    expect(current.unitResources['blue-1'].focus.balance).toBe(5);
    expect(current.recoveryUsage['rest-focus'].uses).toBe(2);
  });

  it('snapshots capacities so later authoring edits and repeated starts cannot mint resources', () => {
    const mutableDefinitions = structuredClone(definitions);
    let initial = createSharedResourceState(mutableDefinitions);
    mutableDefinitions[0].capacity = 99;
    expect(initial.pools['blue-command'].capacitySnapshot).toBe(8);

    const startGrant: RecoveryRule[] = [{ id: 'opening', target: { kind: 'shared', poolId: 'blue-command' }, amount: 1, cap: 8, boundary: 'battle_start' }];
    initial = applyRecoveryBoundary(initial, startGrant, { type: 'battle_start', key: 'battle-1', ordinal: 0 });
    const duplicate = applyRecoveryBoundary(initial, startGrant, { type: 'battle_start', key: 'battle-1', ordinal: 0 });
    expect(duplicate.pools['blue-command'].balance).toBe(6);
    expect(JSON.parse(JSON.stringify(duplicate))).toEqual(duplicate);
  });
});
