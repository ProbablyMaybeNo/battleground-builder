import { describe, expect, it } from 'vitest';
import {
  applyAttackDamage,
  applyCoverBinding,
  completeManualRetreat,
  createInjuryState,
  createMoraleState,
  healInjury,
  moraleAllowsAction,
  resolveMoraleCheck,
  resolveRally,
  resolveSequenceStep,
  startResolutionSequence,
  supplyManualDice,
  triggerMoraleCheck,
  type InjuryPolicy,
  type MoralePolicy,
  type ResolutionSequenceDefinition,
} from './resolutionSequences';

const attackSequence: ResolutionSequenceDefinition = {
  schema: 'nexus.resolution_sequence_definition', version: 1, id: 'attack-chain', name: 'Attack / defense / injury',
  entryStepId: 'attack', maxTransitions: 6,
  steps: [
    { id: 'attack', name: 'Attack', manualDiceCount: 2, bindings: [{ source: 'margin', key: 'attackMargin' }], next: { success: 'defense', critical: 'injury', failure: null, tie: null } },
    { id: 'defense', name: 'Defense', manualDiceCount: 1, bindings: [{ source: 'successes', key: 'defenseSuccesses' }], next: { success: null, critical: null, failure: 'injury', tie: 'injury' } },
    { id: 'injury', name: 'Injury', manualDiceCount: 1, when: { key: 'attackMargin', op: '>', value: 0 }, skipTo: null, bindings: [{ source: 'damage', key: 'rolledDamage' }], next: { success: null, critical: null, failure: null, tie: null } },
  ],
};

describe('Batch 13 resolution sequences', () => {
  it('preserves partial manual dice, branches, bindings, and resolved steps through JSON resume', () => {
    let state = startResolutionSequence(attackSequence);
    state = supplyManualDice(state, [5]);
    expect(state.pendingManualDice).toEqual({ stepId: 'attack', required: 2, rolls: [5] });
    expect(() => resolveSequenceStep(state, { kind: 'success', score: 8, margin: 2 })).toThrow(/needs 1 manual dice/);

    state = supplyManualDice(state, [3]);
    state = resolveSequenceStep(state, { kind: 'success', score: 8, margin: 2 });
    expect(state.currentStepId).toBe('defense');
    expect(state.values.attackMargin).toBe(2);

    state = JSON.parse(JSON.stringify(state));
    state = supplyManualDice(state, [2]);
    state = resolveSequenceStep(state, { kind: 'failure', score: 2, margin: -1, successes: 0 });
    state = supplyManualDice(state, [6]);
    state = resolveSequenceStep(state, { kind: 'critical', score: 6, margin: 3, damage: 4 });

    expect(state.status).toBe('complete');
    expect(state.values).toEqual({ attackMargin: 2, defenseSuccesses: 0, rolledDamage: 4 });
    expect(state.resolvedSteps.map(step => step.stepId)).toEqual(['attack', 'defense', 'injury']);
    expect(state.resolvedSteps[0].manualDice).toEqual([5, 3]);
    expect(() => resolveSequenceStep(state, { kind: 'success', score: 1, margin: 1 })).toThrow(/complete/);
  });

  it('skips optional checks and rejects authored cycles past their visit bound', () => {
    let skipped = startResolutionSequence(attackSequence, { attackMargin: 0 });
    skipped = supplyManualDice(skipped, [6, 6]);
    skipped = resolveSequenceStep(skipped, { kind: 'critical', score: 12, margin: 0 });
    expect(skipped.status).toBe('complete');
    expect(skipped.events.some(item => item.type === 'step_skipped')).toBe(true);

    const cyclic: ResolutionSequenceDefinition = {
      schema: 'nexus.resolution_sequence_definition', version: 1, id: 'cycle', name: 'Bounded cycle', entryStepId: 'a', maxTransitions: 4,
      steps: [{ id: 'a', name: 'A', manualDiceCount: 0, maxVisits: 2, next: { success: 'a' } }],
    };
    let state = startResolutionSequence(cyclic);
    state = resolveSequenceStep(state, { kind: 'success', score: 1, margin: 1 });
    expect(() => resolveSequenceStep(state, { kind: 'success', score: 1, margin: 1 })).toThrow(/visit limit/);
  });

  it('applies only authored numeric, pool, or eligibility cover behavior', () => {
    expect(applyCoverBinding({ fraction: 0.6 })).toEqual({ covered: false, eligible: true, numericModifier: 0, successPoolDiceDelta: 0 });
    expect(applyCoverBinding({ fraction: 0.6 }, { minimumFraction: 0.5, effect: { kind: 'numeric_modifier', modifier: -2 } }).numericModifier).toBe(-2);
    expect(applyCoverBinding({ fraction: 0.6 }, { minimumFraction: 0.5, effect: { kind: 'success_pool', diceDelta: -1 } }).successPoolDiceDelta).toBe(-1);
    expect(applyCoverBinding({ fraction: 0.2 }, { minimumFraction: 0.5, effect: { kind: 'eligibility', eligibleWhen: 'covered' } }).eligible).toBe(false);
  });
});

describe('Batch 13 injury and morale transitions', () => {
  const injury: InjuryPolicy = {
    woundedAtOrBelow: 6, incapacitatedAtOrBelow: 2, eliminatedAtOrBelow: 0,
    maxHealingPerBattle: 3, maxRecoveryUses: 2, allowHealIncapacitated: true,
  };
  const morale: MoralePolicy = { failureState: 'routing', criticalFailureState: 'routing', retreatOnRouting: true, routingAllowedActions: ['retreat', 'rally'] };

  it('applies armor and penetration once, transitions injury, and never implicitly resurrects', () => {
    const initial = createInjuryState(10, 10, injury);
    const wounded = applyAttackDamage(initial, { id: 'shot-1', source: 'fixed', amount: 6, armor: 3, penetration: 1 }, injury);
    expect(wounded.health).toBe(6);
    expect(wounded.condition).toBe('wounded');
    expect(initial.health).toBe(10);

    const duplicate = applyAttackDamage(wounded, { id: 'shot-1', source: 'fixed', amount: 6, armor: 3, penetration: 1 }, injury);
    expect(duplicate.health).toBe(6);
    expect(duplicate.events.at(-1)?.type).toBe('damage_ignored');

    const eliminated = applyAttackDamage(duplicate, { id: 'shot-2', source: 'rolled', amount: 20, armor: 0, penetration: 0 }, injury);
    expect(eliminated.condition).toBe('eliminated');
    expect(() => healInjury(eliminated, 2, injury)).toThrow(/resurrection/);
  });

  it('triggers morale from supported causes, restricts routing, then requires retreat before rally', () => {
    let state = triggerMoraleCheck(createMoraleState(), 'casualty-1', 'casualty');
    state = JSON.parse(JSON.stringify(state));
    state = resolveMoraleCheck(state, 'failure', morale);
    expect(state).toMatchObject({ condition: 'routing', retreatPending: true, pendingCheck: null });
    expect(moraleAllowsAction(state, 'attack', morale)).toBe(false);
    expect(moraleAllowsAction(state, 'retreat', morale)).toBe(true);
    expect(() => resolveRally(state, 'success')).toThrow(/retreat/);

    state = completeManualRetreat(state, 'retreat-1');
    state = resolveRally(state, 'success');
    expect(state.condition).toBe('steady');
    expect(triggerMoraleCheck(state, 'casualty-1', 'casualty')).toEqual(state);
  });

  it('caps healing by total amount and recovery uses', () => {
    let patient = createInjuryState(10, 4, injury);
    patient = healInjury(patient, 2, injury);
    patient = healInjury(patient, 2, injury);
    expect(patient.health).toBe(7);
    expect(patient.healingReceived).toBe(3);
    expect(() => healInjury(patient, 1, injury)).toThrow(/recovery uses/);
  });
});
