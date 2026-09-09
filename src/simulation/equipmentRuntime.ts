/** Serializable, template-snapshotted runtime state for usable equipment. */

export type EquipmentKind = 'weapon' | 'medkit' | 'shield' | 'tool' | 'other';
export type EquipmentBoundary = 'action' | 'activation' | 'team_turn' | 'round';

export interface EquipmentEffect {
  target: 'self' | 'target';
  operation: 'add' | 'set' | 'status';
  key: string;
  value: number;
  duration?: number | null;
}

export interface EquipmentCost {
  source: 'action_points' | 'unit_resource' | 'shared_resource';
  id: string;
  amount: number;
}

export interface EquipmentTemplate {
  schema: 'nexus.equipment_template';
  version: 1;
  id: string;
  name: string;
  kind: EquipmentKind;
  mode: 'active' | 'passive';
  requiredTags: string[];
  effects: EquipmentEffect[];
  useCosts?: EquipmentCost[];
  chargeCapacity?: number;
  usesPerBattle?: number;
  usesPerRound?: number;
  cooldown?: { boundaries: number; boundary: EquipmentBoundary };
  ammunition?: {
    magazineCapacity: number;
    reserveCapacity: number;
    initialMagazine: number;
    initialReserve: number;
    perUse: number;
    reloadAmount?: number;
    reloadCosts?: EquipmentCost[];
  };
  selection?: {
    group: string;
    mustBeEquipped: boolean;
    switchPolicy: 'free' | 'costed';
    switchCosts?: EquipmentCost[];
    switchesPerActivation?: number;
  };
}

export interface EquipmentInstanceState {
  id: string;
  ownerUnitId: string;
  templateSnapshot: EquipmentTemplate;
  disabled: boolean;
  charges: number | null;
  magazine: number | null;
  reserve: number | null;
  usesBattle: number;
  usesByRound: Record<string, number>;
  cooldownRemaining: number;
}

export interface EquipmentRuntimeEvent {
  seq: number;
  type: 'equipment_initialized' | 'equipment_used' | 'equipment_reloaded' | 'equipment_switched' | 'cooldown_advanced' | 'equipment_disabled';
  summary: string;
  details: Record<string, string | number | boolean | null>;
}

export interface EquipmentRuntimeState {
  schema: 'nexus.equipment_runtime';
  version: 1;
  instances: Record<string, EquipmentInstanceState>;
  equipped: Record<string, Record<string, string>>;
  activationSwitches: Record<string, number>;
  appliedOperationIds: string[];
  appliedBoundaryKeys: string[];
  events: EquipmentRuntimeEvent[];
}

export interface EquipmentUseContext {
  operationId: string;
  round: number;
  unitTags: string[];
}

export interface EquipmentAvailability {
  available: boolean;
  reasons: string[];
  costs: EquipmentCost[];
}

export interface EquipmentUseResult {
  state: EquipmentRuntimeState;
  effects: EquipmentEffect[];
  costs: EquipmentCost[];
}

export interface EquipmentSwitchResult {
  state: EquipmentRuntimeState;
  effects: EquipmentEffect[];
  costs: EquipmentCost[];
}

const finite = (value: number, label: string): void => {
  if (!Number.isFinite(value)) throw new Error(`${label} must be finite.`);
};

const count = (value: number, label: string, allowZero = true): void => {
  const minimum = allowZero ? 0 : 1;
  if (!Number.isInteger(value) || value < minimum || value > 1_000_000) throw new Error(`${label} must be an integer from ${minimum} to 1000000.`);
};

function validateCosts(costs: EquipmentCost[] | undefined, label: string): void {
  const seen = new Set<string>();
  for (const cost of costs ?? []) {
    finite(cost.amount, `${label} cost`);
    if (cost.amount < 0) throw new Error(`${label} costs cannot be negative.`);
    const key = `${cost.source}:${cost.id}`;
    if (seen.has(key)) throw new Error(`${label} contains duplicate cost "${key}".`);
    seen.add(key);
  }
}

function validateTemplate(template: EquipmentTemplate): void {
  if (template.schema !== 'nexus.equipment_template' || template.version !== 1 || !template.id || !template.name) throw new Error('Invalid equipment template identity.');
  if (template.chargeCapacity !== undefined) count(template.chargeCapacity, 'Charge capacity');
  if (template.usesPerBattle !== undefined) count(template.usesPerBattle, 'Battle use limit');
  if (template.usesPerRound !== undefined) count(template.usesPerRound, 'Round use limit');
  if (template.cooldown) count(template.cooldown.boundaries, 'Cooldown', false);
  validateCosts(template.useCosts, 'Use');
  validateCosts(template.selection?.switchCosts, 'Switch');
  if (template.selection?.switchesPerActivation !== undefined) count(template.selection.switchesPerActivation, 'Switch limit');
  for (const effect of template.effects) {
    if (!effect.key) throw new Error('Equipment effects require a key.');
    finite(effect.value, `Effect "${effect.key}" value`);
    if (effect.duration !== undefined && effect.duration !== null) count(effect.duration, `Effect "${effect.key}" duration`, false);
  }
  const ammunition = template.ammunition;
  if (ammunition) {
    count(ammunition.magazineCapacity, 'Magazine capacity');
    count(ammunition.reserveCapacity, 'Reserve capacity');
    count(ammunition.initialMagazine, 'Initial magazine');
    count(ammunition.initialReserve, 'Initial reserve');
    count(ammunition.perUse, 'Ammunition per use', false);
    if (ammunition.reloadAmount !== undefined) count(ammunition.reloadAmount, 'Reload amount', false);
    if (ammunition.initialMagazine > ammunition.magazineCapacity || ammunition.initialReserve > ammunition.reserveCapacity) throw new Error('Initial ammunition exceeds its snapshot capacity.');
    validateCosts(ammunition.reloadCosts, 'Reload');
  }
}

const pushEvent = (state: EquipmentRuntimeState, type: EquipmentRuntimeEvent['type'], summary: string, details: EquipmentRuntimeEvent['details']): void => {
  state.events.push({ seq: state.events.length + 1, type, summary, details });
};

export function instantiateEquipment(template: EquipmentTemplate, instanceId: string, ownerUnitId: string): EquipmentInstanceState {
  validateTemplate(template);
  if (!instanceId || !ownerUnitId) throw new Error('Equipment instances require stable instance and owner ids.');
  return {
    id: instanceId, ownerUnitId, templateSnapshot: structuredClone(template), disabled: false,
    charges: template.chargeCapacity ?? null,
    magazine: template.ammunition?.initialMagazine ?? null,
    reserve: template.ammunition?.initialReserve ?? null,
    usesBattle: 0, usesByRound: {}, cooldownRemaining: 0,
  };
}

export function createEquipmentRuntime(instances: EquipmentInstanceState[]): EquipmentRuntimeState {
  const state: EquipmentRuntimeState = {
    schema: 'nexus.equipment_runtime', version: 1, instances: {}, equipped: {}, activationSwitches: {},
    appliedOperationIds: [], appliedBoundaryKeys: [], events: [],
  };
  for (const supplied of instances) {
    if (state.instances[supplied.id]) throw new Error(`Equipment instance "${supplied.id}" is duplicated.`);
    validateTemplate(supplied.templateSnapshot);
    if (!supplied.id || !supplied.ownerUnitId) throw new Error('Equipment instances require stable instance and owner ids.');
    count(supplied.usesBattle, `Battle uses for "${supplied.id}"`);
    count(supplied.cooldownRemaining, `Cooldown for "${supplied.id}"`);
    for (const [round, uses] of Object.entries(supplied.usesByRound)) {
      if (!Number.isInteger(Number(round)) || Number(round) < 1) throw new Error(`Equipment instance "${supplied.id}" has an invalid round counter.`);
      count(uses, `Round uses for "${supplied.id}"`);
    }
    const template = supplied.templateSnapshot;
    if (template.chargeCapacity === undefined ? supplied.charges !== null : supplied.charges === null || supplied.charges < 0 || supplied.charges > template.chargeCapacity) {
      throw new Error(`Equipment instance "${supplied.id}" has invalid charges.`);
    }
    if (!template.ammunition && (supplied.magazine !== null || supplied.reserve !== null)) throw new Error(`Equipment instance "${supplied.id}" has unexpected ammunition.`);
    if (template.ammunition && (supplied.magazine === null || supplied.reserve === null || supplied.magazine < 0 || supplied.magazine > template.ammunition.magazineCapacity || supplied.reserve < 0 || supplied.reserve > template.ammunition.reserveCapacity)) {
      throw new Error(`Equipment instance "${supplied.id}" has invalid ammunition.`);
    }
    state.instances[supplied.id] = structuredClone(supplied);
  }
  pushEvent(state, 'equipment_initialized', `${instances.length} equipment instances initialized.`, { instanceCount: instances.length });
  return state;
}

function instanceById(state: EquipmentRuntimeState, instanceId: string): EquipmentInstanceState {
  const instance = state.instances[instanceId];
  if (!instance) throw new Error(`Equipment instance "${instanceId}" was not found.`);
  return instance;
}

const compatible = (instance: EquipmentInstanceState, tags: string[]): boolean => instance.templateSnapshot.requiredTags.every(tag => tags.includes(tag));

export function equipmentAvailability(state: EquipmentRuntimeState, instanceId: string, context: Omit<EquipmentUseContext, 'operationId'>): EquipmentAvailability {
  const instance = instanceById(state, instanceId);
  const template = instance.templateSnapshot;
  const reasons: string[] = [];
  if (template.mode !== 'active') reasons.push('This equipment is passive.');
  if (instance.disabled) reasons.push('This equipment is disabled.');
  if (!compatible(instance, context.unitTags)) reasons.push('The owner no longer meets the equipment compatibility requirements.');
  if (instance.cooldownRemaining > 0) reasons.push(`Cooldown has ${instance.cooldownRemaining} boundaries remaining.`);
  if (instance.charges !== null && instance.charges < 1) reasons.push('No charges remain.');
  if (template.usesPerBattle !== undefined && instance.usesBattle >= template.usesPerBattle) reasons.push('The battle use limit is exhausted.');
  const roundUses = instance.usesByRound[String(context.round)] ?? 0;
  if (template.usesPerRound !== undefined && roundUses >= template.usesPerRound) reasons.push('The round use limit is exhausted.');
  if (template.ammunition && (instance.magazine ?? 0) < template.ammunition.perUse) reasons.push('The magazine does not contain enough ammunition.');
  const selection = template.selection;
  if (selection?.mustBeEquipped && state.equipped[instance.ownerUnitId]?.[selection.group] !== instance.id) reasons.push(`This equipment is not selected in group "${selection.group}".`);
  return { available: reasons.length === 0, reasons, costs: structuredClone(template.useCosts ?? []) };
}

export function useEquipment(state: EquipmentRuntimeState, instanceId: string, context: EquipmentUseContext): EquipmentUseResult {
  if (!context.operationId) throw new Error('Equipment uses require a stable operation id.');
  if (!Number.isInteger(context.round) || context.round < 1) throw new Error('Equipment use round must be a positive integer.');
  if (state.appliedOperationIds.includes(context.operationId)) return { state: structuredClone(state), effects: [], costs: [] };
  const availability = equipmentAvailability(state, instanceId, context);
  if (!availability.available) throw new Error(`Equipment cannot be used: ${availability.reasons.join(' ')}`);
  const next = structuredClone(state);
  const instance = instanceById(next, instanceId);
  const template = instance.templateSnapshot;
  if (instance.charges !== null) instance.charges -= 1;
  if (template.ammunition) instance.magazine = (instance.magazine ?? 0) - template.ammunition.perUse;
  instance.usesBattle += 1;
  instance.usesByRound[String(context.round)] = (instance.usesByRound[String(context.round)] ?? 0) + 1;
  if (template.cooldown) instance.cooldownRemaining = template.cooldown.boundaries;
  next.appliedOperationIds.push(context.operationId);
  pushEvent(next, 'equipment_used', `${template.name} used.`, {
    operationId: context.operationId, instanceId, charges: instance.charges, magazine: instance.magazine,
    battleUses: instance.usesBattle, roundUses: instance.usesByRound[String(context.round)], cooldown: instance.cooldownRemaining,
  });
  return { state: next, effects: structuredClone(template.effects), costs: availability.costs };
}

export function reloadEquipment(state: EquipmentRuntimeState, instanceId: string, operationId: string): EquipmentUseResult {
  if (!operationId) throw new Error('Reloads require a stable operation id.');
  if (state.appliedOperationIds.includes(operationId)) return { state: structuredClone(state), effects: [], costs: [] };
  const original = instanceById(state, instanceId);
  const ammunition = original.templateSnapshot.ammunition;
  if (!ammunition) throw new Error('This equipment has no magazine.');
  if (original.disabled) throw new Error('Disabled equipment cannot be reloaded.');
  const missing = ammunition.magazineCapacity - (original.magazine ?? 0);
  const amount = Math.min(missing, original.reserve ?? 0, ammunition.reloadAmount ?? ammunition.magazineCapacity);
  if (amount <= 0) throw new Error((original.reserve ?? 0) <= 0 ? 'No reserve ammunition remains.' : 'The magazine is already full.');
  const next = structuredClone(state);
  const instance = instanceById(next, instanceId);
  instance.magazine = (instance.magazine ?? 0) + amount;
  instance.reserve = (instance.reserve ?? 0) - amount;
  next.appliedOperationIds.push(operationId);
  pushEvent(next, 'equipment_reloaded', `${instance.templateSnapshot.name} reloaded.`, { operationId, instanceId, amount, magazine: instance.magazine, reserve: instance.reserve });
  return { state: next, effects: [], costs: structuredClone(ammunition.reloadCosts ?? []) };
}

export function switchEquipment(
  state: EquipmentRuntimeState,
  unitId: string,
  toInstanceId: string,
  activationKey: string,
  unitTags: string[],
  operationId: string,
): EquipmentSwitchResult {
  if (!operationId || !activationKey) throw new Error('Equipment switches require stable operation and activation ids.');
  if (state.appliedOperationIds.includes(operationId)) return { state: structuredClone(state), effects: [], costs: [] };
  const target = instanceById(state, toInstanceId);
  const selection = target.templateSnapshot.selection;
  if (target.ownerUnitId !== unitId) throw new Error('A unit cannot select another unit\'s equipment.');
  if (!selection) throw new Error('This equipment does not belong to a selection group.');
  if (target.disabled) throw new Error('Disabled equipment cannot be selected.');
  if (!compatible(target, unitTags)) throw new Error('This unit is incompatible with the selected equipment.');
  if (target.charges !== null && target.charges < 1) throw new Error('Empty equipment cannot be selected.');
  if (target.templateSnapshot.ammunition && (target.magazine ?? 0) < target.templateSnapshot.ammunition.perUse) throw new Error('Empty equipment cannot be selected.');
  if (state.equipped[unitId]?.[selection.group] === toInstanceId) return { state: structuredClone(state), effects: [], costs: [] };
  const useKey = `${unitId}:${activationKey}`;
  const used = state.activationSwitches[useKey] ?? 0;
  if (selection.switchesPerActivation !== undefined && used >= selection.switchesPerActivation) throw new Error('The activation switch limit is exhausted.');
  const next = structuredClone(state);
  next.equipped[unitId] ??= {};
  next.equipped[unitId][selection.group] = toInstanceId;
  next.activationSwitches[useKey] = used + 1;
  next.appliedOperationIds.push(operationId);
  pushEvent(next, 'equipment_switched', `${target.templateSnapshot.name} selected.`, { operationId, unitId, instanceId: toInstanceId, group: selection.group, activationKey });
  return { state: next, effects: [], costs: selection.switchPolicy === 'costed' ? structuredClone(selection.switchCosts ?? []) : [] };
}

/** Advance matching cooldowns once per stable boundary key. */
export function advanceEquipmentBoundary(state: EquipmentRuntimeState, boundary: EquipmentBoundary, key: string): EquipmentRuntimeState {
  if (!key) throw new Error('Equipment boundaries require a stable key.');
  const marker = `${boundary}:${key}`;
  if (state.appliedBoundaryKeys.includes(marker)) return structuredClone(state);
  const next = structuredClone(state);
  next.appliedBoundaryKeys.push(marker);
  let advanced = 0;
  for (const instance of Object.values(next.instances)) {
    if (instance.templateSnapshot.cooldown?.boundary !== boundary || instance.cooldownRemaining <= 0) continue;
    instance.cooldownRemaining -= 1;
    advanced += 1;
  }
  pushEvent(next, 'cooldown_advanced', `${advanced} equipment cooldowns advanced.`, { boundary, boundaryKey: key, instanceCount: advanced });
  return next;
}

export function setEquipmentDisabled(state: EquipmentRuntimeState, instanceId: string, disabled: boolean, operationId: string): EquipmentRuntimeState {
  if (!operationId) throw new Error('Equipment state changes require a stable operation id.');
  if (state.appliedOperationIds.includes(operationId)) return structuredClone(state);
  const next = structuredClone(state);
  instanceById(next, instanceId).disabled = disabled;
  next.appliedOperationIds.push(operationId);
  pushEvent(next, 'equipment_disabled', `${instanceId} ${disabled ? 'disabled' : 'enabled'}.`, { operationId, instanceId, disabled });
  return next;
}

export function passiveEquipmentEffects(state: EquipmentRuntimeState, unitId: string, unitTags: string[]): EquipmentEffect[] {
  return Object.values(state.instances)
    .filter(instance => instance.ownerUnitId === unitId && !instance.disabled && instance.templateSnapshot.mode === 'passive' && compatible(instance, unitTags))
    .flatMap(instance => structuredClone(instance.templateSnapshot.effects));
}

/** Configurable examples. Their names do not carry any runtime behavior. */
export function reusableEquipmentTemplates(): EquipmentTemplate[] {
  return [
    {
      schema: 'nexus.equipment_template', version: 1, id: 'example.medkit', name: 'Medkit', kind: 'medkit', mode: 'active', requiredTags: [],
      chargeCapacity: 2, usesPerRound: 1, effects: [{ target: 'target', operation: 'add', key: 'health', value: 2 }],
    },
    {
      schema: 'nexus.equipment_template', version: 1, id: 'example.shield', name: 'Shield', kind: 'shield', mode: 'passive', requiredTags: [],
      effects: [{ target: 'self', operation: 'add', key: 'armor', value: 1 }],
    },
    {
      schema: 'nexus.equipment_template', version: 1, id: 'example.tool', name: 'Utility tool', kind: 'tool', mode: 'active', requiredTags: [],
      cooldown: { boundaries: 1, boundary: 'activation' }, effects: [{ target: 'target', operation: 'status', key: 'assisted', value: 1, duration: 1 }],
    },
  ];
}
