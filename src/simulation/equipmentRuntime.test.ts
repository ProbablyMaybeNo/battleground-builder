import { describe, expect, it } from 'vitest';
import {
  advanceEquipmentBoundary,
  createEquipmentRuntime,
  equipmentAvailability,
  instantiateEquipment,
  passiveEquipmentEffects,
  reloadEquipment,
  reusableEquipmentTemplates,
  setEquipmentDisabled,
  switchEquipment,
  useEquipment,
  type EquipmentTemplate,
} from './equipmentRuntime';

const rifle = (id = 'rifle'): EquipmentTemplate => ({
  schema: 'nexus.equipment_template', version: 1, id, name: 'Configurable rifle', kind: 'weapon', mode: 'active', requiredTags: ['soldier'],
  effects: [{ target: 'target', operation: 'add', key: 'damage', value: 2 }],
  useCosts: [{ source: 'action_points', id: 'ap', amount: 1 }],
  usesPerRound: 2,
  cooldown: { boundaries: 1, boundary: 'action' },
  ammunition: { magazineCapacity: 2, reserveCapacity: 6, initialMagazine: 2, initialReserve: 4, perUse: 1, reloadAmount: 2, reloadCosts: [{ source: 'unit_resource', id: 'supply', amount: 1 }] },
  selection: { group: 'weapon', mustBeEquipped: true, switchPolicy: 'costed', switchCosts: [{ source: 'action_points', id: 'ap', amount: 1 }], switchesPerActivation: 1 },
});

function runtime() {
  return createEquipmentRuntime([
    instantiateEquipment(rifle('rifle-a'), 'rifle-a-1', 'unit-1'),
    instantiateEquipment(rifle('rifle-b'), 'rifle-b-1', 'unit-1'),
  ]);
}

describe('Batch 15 equipment runtime', () => {
  it('switches, fires, enforces cooldown and round limits, then reloads from reserve', () => {
    let state = runtime();
    const switched = switchEquipment(state, 'unit-1', 'rifle-a-1', 'activation-1', ['soldier'], 'switch-1');
    state = switched.state;
    expect(switched.costs).toEqual([{ source: 'action_points', id: 'ap', amount: 1 }]);

    let used = useEquipment(state, 'rifle-a-1', { operationId: 'shot-1', round: 1, unitTags: ['soldier'] });
    state = used.state;
    expect(used.effects).toEqual([{ target: 'target', operation: 'add', key: 'damage', value: 2 }]);
    expect(state.instances['rifle-a-1'].magazine).toBe(1);
    expect(() => useEquipment(state, 'rifle-a-1', { operationId: 'shot-too-soon', round: 1, unitTags: ['soldier'] })).toThrow(/Cooldown/);

    state = advanceEquipmentBoundary(state, 'action', 'action-1');
    used = useEquipment(state, 'rifle-a-1', { operationId: 'shot-2', round: 1, unitTags: ['soldier'] });
    state = used.state;
    expect(state.instances['rifle-a-1'].magazine).toBe(0);
    state = advanceEquipmentBoundary(state, 'action', 'action-2');
    expect(equipmentAvailability(state, 'rifle-a-1', { round: 1, unitTags: ['soldier'] }).reasons).toContain('The round use limit is exhausted.');

    const reloaded = reloadEquipment(state, 'rifle-a-1', 'reload-1');
    state = reloaded.state;
    expect(reloaded.costs).toEqual([{ source: 'unit_resource', id: 'supply', amount: 1 }]);
    expect(state.instances['rifle-a-1']).toMatchObject({ magazine: 2, reserve: 2 });
    expect(useEquipment(state, 'rifle-a-1', { operationId: 'shot-3', round: 2, unitTags: ['soldier'] }).state.instances['rifle-a-1'].magazine).toBe(1);
  });

  it('enforces disabled, incompatible, empty, and switching constraints immutably', () => {
    let state = runtime();
    state = switchEquipment(state, 'unit-1', 'rifle-a-1', 'activation-1', ['soldier'], 'switch-1').state;
    const beforeSecond = structuredClone(state);
    expect(() => switchEquipment(state, 'unit-1', 'rifle-b-1', 'activation-1', ['soldier'], 'switch-2')).toThrow(/switch limit/);
    expect(state).toEqual(beforeSecond);

    expect(() => useEquipment(state, 'rifle-a-1', { operationId: 'bad-tags', round: 1, unitTags: [] })).toThrow(/compatibility/);
    state = setEquipmentDisabled(state, 'rifle-a-1', true, 'disable-1');
    expect(() => useEquipment(state, 'rifle-a-1', { operationId: 'disabled-use', round: 1, unitTags: ['soldier'] })).toThrow(/disabled/);
  });

  it('snapshots each instance independently from its template and from sibling instances', () => {
    const template = rifle();
    const first = instantiateEquipment(template, 'one', 'unit-1');
    const second = instantiateEquipment(template, 'two', 'unit-1');
    template.ammunition!.magazineCapacity = 99;
    template.effects[0].value = 99;
    first.magazine = 0;
    first.templateSnapshot.effects[0].value = 7;
    expect(second.magazine).toBe(2);
    expect(second.templateSnapshot.ammunition?.magazineCapacity).toBe(2);
    expect(second.templateSnapshot.effects[0].value).toBe(2);
  });

  it('uses configurable active/passive templates without deriving behavior from names', () => {
    const [medkit, shield, tool] = reusableEquipmentTemplates();
    expect(medkit.effects).toEqual([{ target: 'target', operation: 'add', key: 'health', value: 2 }]);
    expect(tool.cooldown).toEqual({ boundaries: 1, boundary: 'activation' });
    let charged = createEquipmentRuntime([instantiateEquipment(medkit, 'medkit-1', 'unit-1')]);
    charged = useEquipment(charged, 'medkit-1', { operationId: 'heal-1', round: 1, unitTags: [] }).state;
    charged = useEquipment(charged, 'medkit-1', { operationId: 'heal-2', round: 2, unitTags: [] }).state;
    expect(charged.instances['medkit-1'].charges).toBe(0);
    expect(() => useEquipment(charged, 'medkit-1', { operationId: 'heal-3', round: 3, unitTags: [] })).toThrow(/charges/);

    let state = createEquipmentRuntime([instantiateEquipment(shield, 'shield-1', 'unit-1')]);
    expect(passiveEquipmentEffects(state, 'unit-1', [])).toEqual([{ target: 'self', operation: 'add', key: 'armor', value: 1 }]);
    state = setEquipmentDisabled(state, 'shield-1', true, 'break-shield');
    expect(passiveEquipmentEffects(state, 'unit-1', [])).toEqual([]);
  });

  it('preserves exact JSON state and makes operation/boundary replay idempotent', () => {
    let state = switchEquipment(runtime(), 'unit-1', 'rifle-a-1', 'activation-1', ['soldier'], 'switch-1').state;
    state = useEquipment(state, 'rifle-a-1', { operationId: 'shot-1', round: 1, unitTags: ['soldier'] }).state;
    const duplicateUse = useEquipment(state, 'rifle-a-1', { operationId: 'shot-1', round: 1, unitTags: ['soldier'] }).state;
    expect(duplicateUse).toEqual(state);
    state = advanceEquipmentBoundary(state, 'action', 'after-shot');
    expect(advanceEquipmentBoundary(state, 'action', 'after-shot')).toEqual(state);
    expect(JSON.parse(JSON.stringify(state))).toEqual(state);
  });
});
