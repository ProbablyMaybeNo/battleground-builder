import { describe, expect, it, vi } from 'vitest';
import { battleExample } from './battleExample';
import { defaultBattleRules, executeBattleAction, startBattle, validateBattleRuntime } from './battleRuntime';
import type { BattleCheckResolver, BattleRuntime } from './battleRuntimeTypes';
import { defaultPhase2Configuration, validatePhase2Configuration } from './phase2Completion';
import { objectiveInteractionError, objectiveOperations, type ObjectiveOperation } from './objectiveInteractions';

const resolver: BattleCheckResolver = vi.fn(async () => { throw new Error('No dice expected in an unchecked interaction.'); });

function fixture() {
  const setup = battleExample();
  setup.units[0].position = { x: 9, y: 9, z: 0 };
  setup.board.markers.push({ id: 'extraction', type: 'deployment', name: 'Extraction zone', x: 1, y: 1, w: 2, d: 2, color: '#ffffff', notes: '' });
  const configuration = defaultPhase2Configuration(setup);
  Object.assign(configuration.objectives[0], { kind: 'pickup', deliveryMarkerId: 'extraction', interactionRange: 0 });
  configuration.victory.threshold = 100;
  const rules = defaultBattleRules(setup);
  Object.assign(rules, { healthStatId: 'health', actionsPerUnit: 10, moveAllowance: 30, objectivePoints: 100, phase2: configuration });
  return startBattle(setup, rules, 42);
}

const act = (runtime: BattleRuntime, operation: ObjectiveOperation, actorId = runtime.setup.units[0].id) => executeBattleAction(runtime, { type: 'objectiveInteract', actorId, objectiveId: 'demo-objective', operation }, resolver);

describe('objective pickup, drop and delivery', () => {
  it('rejects delivery at the source without changing carrier, dice, events or resources', async () => {
    const carried = await act(fixture(), 'pickup');
    const before = structuredClone(carried);
    expect(carried.phase2!.score.cyan).toBe(0);
    await expect(act(carried, 'deliver')).rejects.toThrow('delivery destination');
    expect(carried).toEqual(before);
  });

  it('delivers at the destination, awards once and does not move source markers', async () => {
    const carried = await act(fixture(), 'pickup');
    const board = structuredClone(carried.setup.board);
    carried.setup.units[0].position = { x: 2, y: 2, z: 0 };
    const delivered = await act(carried, 'deliver');
    expect(delivered.phase2!.objectives['demo-objective']).toMatchObject({ delivered: true, carrierId: null });
    expect(delivered.phase2!.score.cyan).toBe(1);
    expect(delivered.scores.cyan).toBe(1);
    expect(delivered.events.at(-1)!.details).toContain('Delivered to Extraction zone.');
    expect(delivered.setup.board).toEqual(board);
    const restored = validateBattleRuntime(JSON.parse(JSON.stringify(delivered)));
    await expect(act(restored, 'deliver')).rejects.toThrow('already been delivered');
    await expect(act(restored, 'pickup')).rejects.toThrow('already been delivered');
    expect(restored.phase2!.score.cyan).toBe(1);
  });

  it('drops at the current position, reloads, and can only be picked up within reach of that position', async () => {
    const carried = await act(fixture(), 'pickup');
    const moved = await executeBattleAction(carried, { type: 'move', actorId: carried.setup.units[0].id, destination: { x: 7, y: 5, z: 0 } }, resolver);
    const dropped = await act(moved, 'drop');
    expect(dropped.phase2!.objectives['demo-objective'].droppedPosition).toEqual({ x: 7, y: 5, z: 0 });
    expect(dropped.phase2!.score.cyan).toBe(0);
    const restored = validateBattleRuntime(JSON.parse(JSON.stringify(dropped)));
    restored.setup.units[0].position = { x: 9, y: 9, z: 0 };
    await expect(act(restored, 'pickup')).rejects.toThrow('within range of the objective');
    restored.setup.units[0].position = { x: 7, y: 5, z: 0 };
    const pickedUp = await act(restored, 'pickup');
    expect(pickedUp.phase2!.objectives['demo-objective'].droppedPosition).toBeUndefined();
    expect(pickedUp.phase2!.objectives['demo-objective'].carrierId).toBe(restored.setup.units[0].id);
  });

  it('rejects pickup while carried and drop/delivery by another friendly unit', async () => {
    const carried = await act(fixture(), 'pickup');
    const other = carried.setup.units[1].id;
    await expect(act(carried, 'pickup', other)).rejects.toThrow('already carried');
    for (const operation of ['drop', 'deliver'] as const) await expect(act(carried, operation, other)).rejects.toThrow('Only the current carrier');
  });

  it('rejects delivery and drop before pickup', async () => {
    for (const operation of ['drop', 'deliver'] as const) await expect(act(fixture(), operation)).rejects.toThrow('Only the current carrier');
  });

  it('keeps older saves without a dropped position loadable', async () => {
    const runtime = validateBattleRuntime(JSON.parse(JSON.stringify(fixture())));
    expect(runtime.phase2!.objectives['demo-objective'].droppedPosition).toBeUndefined();
    expect((await act(runtime, 'pickup')).phase2!.objectives['demo-objective'].carrierId).toBe(runtime.setup.units[0].id);
  });

  it('uses circle and rotated rectangular base reach at the exact authored boundary', async () => {
    const carried = await act(fixture(), 'pickup');
    carried.setup.units[0].position = { x: 3.5, y: 2, z: 0 };
    expect(objectiveInteractionError(carried, carried.phase2!, carried.setup.units[0].id, 'demo-objective', 'deliver')).toBeNull();
    carried.setup.units[0].position.x = 3.51;
    expect(objectiveInteractionError(carried, carried.phase2!, carried.setup.units[0].id, 'demo-objective', 'deliver')).toContain('delivery destination');
    Object.assign(carried.setup.units[0], { baseShape: 'rectangle', baseDiameter: 1, baseDepth: 2, facing: 90, position: { x: 4, y: 2, z: 0 } });
    expect(objectiveInteractionError(carried, carried.phase2!, carried.setup.units[0].id, 'demo-objective', 'deliver')).toBeNull();
  });

  it('includes elevation and explicit range when measuring destination reach', async () => {
    const carried = await act(fixture(), 'pickup');
    carried.setup.units[0].position = { x: 2, y: 2, z: 3 };
    const error = () => objectiveInteractionError(carried, carried.phase2!, carried.setup.units[0].id, 'demo-objective', 'deliver');
    expect(error()).toContain('delivery destination');
    carried.phase2!.configuration.objectives[0].interactionRange = 3;
    expect(error()).toBeNull();
  });

  it('maps each authored kind to its own operations and rejects silent capture substitution', async () => {
    for (const kind of ['capture', 'hold', 'contest'] as const) {
      const runtime = fixture();
      const definition = runtime.phase2!.configuration.objectives[0];
      definition.kind = kind;
      expect(objectiveOperations(definition)).toEqual([kind]);
      await expect(act(runtime, 'pickup')).rejects.toThrow('does not support pickup');
    }
    await expect(act(fixture(), 'capture')).rejects.toThrow('does not support capture');
    for (const kind of ['pickup', 'carry', 'deliver'] as const) expect(objectiveOperations({ ...fixture().phase2!.configuration.objectives[0], kind })).toEqual(['pickup', 'drop', 'deliver']);
  });

  it('enforces eligible teams and carrier tags', async () => {
    const runtime = fixture();
    runtime.phase2!.configuration.objectives[0].eligibleTeamIds = ['amber'];
    await expect(act(runtime, 'pickup')).rejects.toThrow('not eligible');
    delete runtime.phase2!.configuration.objectives[0].eligibleTeamIds;
    runtime.phase2!.configuration.objectives[0].carrierTags = ['courier'];
    await expect(act(runtime, 'pickup')).rejects.toThrow('carrier tags');
    const profileId = runtime.setup.units[0].profileSnapshot.id;
    runtime.setup.content.profiles.find(profile => profile.id === profileId)!.tags = ['courier'];
    for (const unit of runtime.setup.units) if (unit.profileSnapshot.id === profileId) unit.profileSnapshot.tags = ['courier'];
    expect((await act(runtime, 'pickup')).phase2!.objectives['demo-objective'].carrierId).toBe(runtime.setup.units[0].id);
  });

  it('rejects eliminated actors and respects pending reactions and activation ownership', () => {
    const runtime = fixture(), actor = runtime.setup.units[0];
    const error = () => objectiveInteractionError(runtime, runtime.phase2!, actor.id, 'demo-objective', 'pickup');
    runtime.eliminated.push(actor.id);
    expect(error()).toContain('living deployed');
    runtime.eliminated = [];
    runtime.reaction = { triggerActorId: actor.id, trigger: 'move', eligible: [runtime.setup.units[2].id], index: 0 };
    expect(error()).toContain('pending');
    delete runtime.reaction;
    runtime.rules.turnMode = 'alternating-unit';
    runtime.activation = { unitIds: [], completed: [] };
    expect(error()).toContain('Activate');
    runtime.activation.unitIds = [actor.id];
    expect(error()).toBeNull();
    runtime.turnIndex = 1;
    expect(error()).toContain('active team');
  });

  it('does not silently bypass a configured interaction check', async () => {
    const runtime = fixture();
    runtime.phase2!.configuration.objectives[0].interactionCheckId = 'needs-check';
    await expect(act(runtime, 'pickup')).rejects.toThrow('Objective check needs-check is missing');
  });

  it('does not credit deferred boundary scoring or repeatedly farm pickup-only objectives', async () => {
    const runtime = fixture();
    delete runtime.phase2!.configuration.objectives[0].deliveryMarkerId;
    const first = await act(runtime, 'pickup');
    expect(first.scores.cyan).toBe(1);
    const second = await act(await act(first, 'drop'), 'pickup');
    expect(second.scores.cyan).toBe(1);
    const deferred = fixture();
    deferred.phase2!.configuration.objectives[0].kind = 'hold';
    deferred.phase2!.configuration.objectives[0].scoreBoundary = 'round';
    const held = await act(deferred, 'hold');
    expect(held.scores.cyan).toBe(0);
    expect(held.phase2!.score.cyan).toBe(0);
  });

  it('rejects missing destination markers, invalid teams/tags and corrupt saved carrier/position data', () => {
    const runtime = fixture();
    const invalid = structuredClone(runtime.phase2!.configuration);
    invalid.objectives[0].deliveryMarkerId = runtime.setup.board.structures[0].id;
    expect(() => validatePhase2Configuration(invalid, runtime.setup)).toThrow('board marker');
    invalid.objectives[0].deliveryMarkerId = 'extraction';
    invalid.objectives[0].eligibleTeamIds = ['missing'];
    expect(() => validatePhase2Configuration(invalid, runtime.setup)).toThrow('eligible team');
    delete invalid.objectives[0].eligibleTeamIds;
    invalid.objectives[0].carrierTags = [''];
    expect(() => validatePhase2Configuration(invalid, runtime.setup)).toThrow('objectives');
    runtime.phase2!.objectives['demo-objective'].carrierId = 'missing';
    expect(() => validateBattleRuntime(runtime)).toThrow('Invalid state for objective');
    runtime.phase2!.objectives['demo-objective'].carrierId = null;
    runtime.phase2!.objectives['demo-objective'].droppedPosition = { x: -1, y: 2, z: 0 };
    expect(() => validateBattleRuntime(runtime)).toThrow('Invalid dropped position');
  });
});
