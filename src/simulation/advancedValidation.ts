import type {AdvancedCheck, FaceEffect, MechanicModifier, ModifierCondition, ModifierEffect, OutcomeRule} from './advancedTypes';
import type {Comparison} from './mechanics';

const COMPARISONS = new Set<Comparison>(['>=', '>', '==', '<=', '<', '!=']);
const SOURCES = new Set(['score', 'margin', 'actor', 'target']);
const TRIGGERS = new Set(['always', 'success', 'failure', 'critical', 'tie']);

export class AdvancedValidationError extends Error {
 readonly path: string;
 constructor(path: string, message: string) {
  super(`${path}: ${message}`);
  this.name = 'AdvancedValidationError';
  this.path = path;
 }
}

function fail(path: string, message: string): never {
 throw new AdvancedValidationError(path, message);
}

function recordAt(value: unknown, path: string): Record<string, unknown> {
 if (!value || typeof value !== 'object' || Array.isArray(value)) fail(path, 'expected an object');
 return value as Record<string, unknown>;
}

function exactKeys(value: Record<string, unknown>, allowed: readonly string[], path: string): void {
 const accepted = new Set(allowed);
 for (const key of Object.keys(value)) if (!accepted.has(key)) fail(`${path}.${key}`, 'unsupported key');
}

function stringAt(value: unknown, path: string, allowEmpty = false): string {
 if (typeof value !== 'string' || (!allowEmpty && value.trim().length === 0)) fail(path, allowEmpty ? 'expected a string' : 'expected a non-empty string');
 return value;
}

function anyStringAt(value: unknown, path: string): string {
 if (typeof value !== 'string') fail(path, 'expected a string');
 return value;
}

function keyAt(value: unknown, path: string): string {
 const key = stringAt(value, path);
 if (key.length > 100) fail(path, 'cannot exceed 100 characters');
 return key;
}

function finiteAt(value: unknown, path: string): number {
 if (typeof value !== 'number' || !Number.isFinite(value)) fail(path, 'expected a finite number');
 return value;
}

function integerAt(value: unknown, minimum: number, maximum: number, path: string): number {
 const number = finiteAt(value, path);
 if (!Number.isInteger(number) || number < minimum || number > maximum) fail(path, `expected a whole number from ${minimum} to ${maximum}`);
 return number;
}

function comparisonAt(value: unknown, path: string): Comparison {
 if (typeof value !== 'string' || !COMPARISONS.has(value as Comparison)) fail(path, 'expected a supported comparison');
 return value as Comparison;
}

function arrayAt(value: unknown, path: string): unknown[] {
 if (!Array.isArray(value)) fail(path, 'expected an array');
 return value;
}

function parseFaceEffect(value: unknown, path: string): FaceEffect {
 const object = recordAt(value, path);
 exactKeys(object, ['op', 'value', 'limit'], path);
 if (!Object.hasOwn(object, 'op')) fail(`${path}.op`, 'is required');
 if (!Object.hasOwn(object, 'value')) fail(`${path}.value`, 'is required');
 if (!Object.hasOwn(object, 'limit')) fail(`${path}.limit`, 'is required');
 const op = comparisonAt(object.op, `${path}.op`);
 const result = {op, value: finiteAt(object.value, `${path}.value`), limit: integerAt(object.limit, 0, 10, `${path}.limit`)};
 return result;
}

function parseSelection(value: unknown, path: string): NonNullable<AdvancedCheck['selection']> {
 const object = recordAt(value, path);
 exactKeys(object, ['mode', 'count'], path);
 if (!Object.hasOwn(object, 'mode')) fail(`${path}.mode`, 'is required');
 if (!Object.hasOwn(object, 'count')) fail(`${path}.count`, 'is required');
 const mode = object.mode;
 if (mode !== 'keep_highest' && mode !== 'keep_lowest' && mode !== 'drop_highest' && mode !== 'drop_lowest') fail(`${path}.mode`, 'expected a supported selection mode');
 return {mode, count: integerAt(object.count, 0, 200, `${path}.count`)};
}

function parseCancellation(value: unknown, path: string): NonNullable<AdvancedCheck['cancellation']> {
 const object = recordAt(value, path);
 exactKeys(object, ['face', 'count'], path);
 if (!Object.hasOwn(object, 'face')) fail(`${path}.face`, 'is required');
 if (!Object.hasOwn(object, 'count')) fail(`${path}.count`, 'is required');
 return {face: finiteAt(object.face, `${path}.face`), count: integerAt(object.count, 1, 20, `${path}.count`)};
}

function parseDefender(value: unknown, path: string): NonNullable<AdvancedCheck['defender']> {
 const object = recordAt(value, path);
 exactKeys(object, ['mode', 'faces', 'poolThreshold', 'reroll', 'explode', 'selection', 'cancellation'], path);
 if (!Object.hasOwn(object, 'mode')) fail(`${path}.mode`, 'is required');
 const mode = object.mode;
 if (mode !== 'sum' && mode !== 'keep_highest' && mode !== 'keep_lowest' && mode !== 'count_successes') fail(`${path}.mode`, 'expected a supported dice mode');
 const result: NonNullable<AdvancedCheck['defender']> = {mode};
 if (object.faces !== undefined) {
  const faces = arrayAt(object.faces, `${path}.faces`);
  if (faces.length < 2) fail(`${path}.faces`, 'must contain at least 2 faces');
  if (faces.length > 100) fail(`${path}.faces`, 'cannot contain more than 100 faces');
  result.faces = faces.map((face, index) => finiteAt(face, `${path}.faces[${index}]`));
 }
 if (object.poolThreshold !== undefined) result.poolThreshold = finiteAt(object.poolThreshold, `${path}.poolThreshold`);
 if (object.reroll !== undefined) result.reroll = parseFaceEffect(object.reroll, `${path}.reroll`);
 if (object.explode !== undefined) result.explode = parseFaceEffect(object.explode, `${path}.explode`);
 if (object.selection !== undefined) result.selection = parseSelection(object.selection, `${path}.selection`);
 if (object.cancellation !== undefined) result.cancellation = parseCancellation(object.cancellation, `${path}.cancellation`);
 return result;
}

function parseCritical(value: unknown, path: string): NonNullable<AdvancedCheck['critical']> {
 const object = recordAt(value, path);
 exactKeys(object, ['basis', 'op', 'value'], path);
 if (!Object.hasOwn(object, 'basis')) fail(`${path}.basis`, 'is required');
 if (!Object.hasOwn(object, 'op')) fail(`${path}.op`, 'is required');
 if (!Object.hasOwn(object, 'value')) fail(`${path}.value`, 'is required');
 const basis = object.basis;
 if (basis !== 'natural' && basis !== 'total' && basis !== 'margin') fail(`${path}.basis`, 'expected natural, total or margin');
 return {basis, op: comparisonAt(object.op, `${path}.op`), value: finiteAt(object.value, `${path}.value`)};
}

function parseCondition(value: unknown, path: string, statIds?: Set<string>): OutcomeRule['conditions'][number] {
 const object = recordAt(value, path);
 exactKeys(object, ['source', 'key', 'op', 'value'], path);
 for (const key of ['source', 'key', 'op', 'value']) if (!Object.hasOwn(object, key)) fail(`${path}.${key}`, 'is required');
 const source = object.source;
 if (typeof source !== 'string' || !SOURCES.has(source)) fail(`${path}.source`, 'expected score, margin, actor or target');
 const key = (source === 'actor' || source === 'target') ? keyAt(object.key, `${path}.key`) : anyStringAt(object.key, `${path}.key`);
 if ((source === 'actor' || source === 'target') && statIds && !statIds.has(key)) fail(`${path}.key`, `references missing stat "${key}"`);
 return {source: source as OutcomeRule['conditions'][number]['source'], key, op: comparisonAt(object.op, `${path}.op`), value: finiteAt(object.value, `${path}.value`)};
}

function parseCost(value: unknown, path: string, statIds?: Set<string>): OutcomeRule['costs'][number] {
 const object = recordAt(value, path);
 exactKeys(object, ['target', 'key', 'amount'], path);
 for (const key of ['target', 'key', 'amount']) if (!Object.hasOwn(object, key)) fail(`${path}.${key}`, 'is required');
 if (object.target !== 'actor' && object.target !== 'target') fail(`${path}.target`, 'expected actor or target');
 const amount = finiteAt(object.amount, `${path}.amount`);
 if (amount < 0) fail(`${path}.amount`, 'must be greater than or equal to zero');
 const key = keyAt(object.key, `${path}.key`);
 if (statIds && !statIds.has(key)) fail(`${path}.key`, `references missing stat "${key}"`);
 return {target: object.target, key, amount};
}

function parseEffect(value: unknown, path: string, statIds?: Set<string>): OutcomeRule['effects'][number] {
 const object = recordAt(value, path);
 exactKeys(object, ['target', 'operation', 'key', 'value', 'duration'], path);
 for (const key of ['target', 'operation', 'key', 'value', 'duration']) if (!Object.hasOwn(object, key)) fail(`${path}.${key}`, 'is required');
 if (object.target !== 'actor' && object.target !== 'target') fail(`${path}.target`, 'expected actor or target');
 if (object.operation !== 'add' && object.operation !== 'set' && object.operation !== 'status') fail(`${path}.operation`, 'unsupported operation');
 const key = keyAt(object.key, `${path}.key`);
 if (object.operation !== 'status' && statIds && !statIds.has(key)) fail(`${path}.key`, `references missing stat "${key}"`);
 const effectValue = finiteAt(object.value, `${path}.value`);
 if (object.operation === 'status' && effectValue < 0) fail(`${path}.value`, 'status stacks must be nonnegative');
 const duration = object.duration === null ? null : integerAt(object.duration, 1, 2_147_483_647, `${path}.duration`);
 return {target: object.target, operation: object.operation, key, value: effectValue, duration};
}

function parseRule(value: unknown, index: number, statIds?: Set<string>): OutcomeRule {
 const path = `$.rules[${index}]`;
 const object = recordAt(value, path);
 exactKeys(object, ['id', 'name', 'trigger', 'priority', 'stacking', 'conditions', 'costs', 'effects'], path);
 for (const key of ['id', 'name', 'trigger', 'priority', 'stacking', 'conditions', 'costs', 'effects']) if (!Object.hasOwn(object, key)) fail(`${path}.${key}`, 'is required');
 const id = anyStringAt(object.id, `${path}.id`);
 const name = anyStringAt(object.name, `${path}.name`);
 if (typeof object.trigger !== 'string' || !TRIGGERS.has(object.trigger)) fail(`${path}.trigger`, 'expected a supported trigger');
 const stacking = object.stacking;
 if (stacking !== 'stack' && stacking !== 'once') fail(`${path}.stacking`, 'expected stack or once');
 const conditions = arrayAt(object.conditions, `${path}.conditions`).map((entry, conditionIndex) => parseCondition(entry, `${path}.conditions[${conditionIndex}]`, statIds));
 const costs = arrayAt(object.costs, `${path}.costs`).map((entry, costIndex) => parseCost(entry, `${path}.costs[${costIndex}]`, statIds));
 const effects = arrayAt(object.effects, `${path}.effects`).map((entry, effectIndex) => parseEffect(entry, `${path}.effects[${effectIndex}]`, statIds));
 return {id, name, trigger: object.trigger as OutcomeRule['trigger'], priority: finiteAt(object.priority, `${path}.priority`), stacking, conditions, costs, effects};
}

function parseModifier(value: unknown, index: number, statIds?: Set<string>): MechanicModifier {
 const path = `$.modifiers[${index}]`;
 const object = recordAt(value, path);
 exactKeys(object, ['id', 'name', 'enabled', 'conditions', 'effects'], path);
 for (const key of ['id', 'name', 'enabled', 'conditions', 'effects']) if (!Object.hasOwn(object, key)) fail(`${path}.${key}`, 'is required');
 const id = stringAt(object.id, `${path}.id`);
 const name = stringAt(object.name, `${path}.name`);
 if (typeof object.enabled !== 'boolean') fail(`${path}.enabled`, 'expected true or false');
 const conditions = arrayAt(object.conditions, `${path}.conditions`).map((entry, conditionIndex): ModifierCondition => {
  const conditionPath = `${path}.conditions[${conditionIndex}]`;
  const condition = recordAt(entry, conditionPath);
  exactKeys(condition, ['source', 'key', 'op', 'value'], conditionPath);
  for (const key of ['source', 'key', 'op', 'value']) if (!Object.hasOwn(condition, key)) fail(`${conditionPath}.${key}`, 'is required');
  if (condition.source !== 'actor' && condition.source !== 'target') fail(`${conditionPath}.source`, 'expected actor or target');
  const key = keyAt(condition.key, `${conditionPath}.key`);
  if (statIds && !statIds.has(key)) fail(`${conditionPath}.key`, `references missing stat "${key}"`);
  return {source: condition.source, key, op: comparisonAt(condition.op, `${conditionPath}.op`), value: finiteAt(condition.value, `${conditionPath}.value`)};
 });
 const effects = arrayAt(object.effects, `${path}.effects`).map((entry, effectIndex): ModifierEffect => {
  const effectPath = `${path}.effects[${effectIndex}]`;
  const effect = recordAt(entry, effectPath);
  if (effect.type === 'roll_modifier' || effect.type === 'roll_add' || effect.type === 'roll_subtract' || effect.type === 'target_number' || effect.type === 'dice_count') {
   exactKeys(effect, ['type', 'amount'], effectPath);
   if (!Object.hasOwn(effect, 'amount')) fail(`${effectPath}.amount`, 'is required');
   const amount = finiteAt(effect.amount, `${effectPath}.amount`);
   if (effect.type === 'dice_count' && !Number.isInteger(amount)) fail(`${effectPath}.amount`, 'must be a whole number');
   if ((effect.type === 'roll_add' || effect.type === 'roll_subtract') && amount < 0) fail(`${effectPath}.amount`, 'must be zero or greater');
   return {type: effect.type, amount};
  }
  if (effect.type === 'reroll' || effect.type === 'explode') {
   exactKeys(effect, ['type', 'op', 'value', 'limit'], effectPath);
   for (const key of ['op', 'value', 'limit']) if (!Object.hasOwn(effect, key)) fail(`${effectPath}.${key}`, 'is required');
   return {type: effect.type, op: comparisonAt(effect.op, `${effectPath}.op`), value: finiteAt(effect.value, `${effectPath}.value`), limit: integerAt(effect.limit, 0, 10, `${effectPath}.limit`)};
  }
  fail(`${effectPath}.type`, 'expected a roll adjustment, target_number, dice_count, reroll or explode');
 });
 if (effects.length < 1 || effects.length > 8) fail(`${path}.effects`, 'must contain 1 to 8 effects');
 if (conditions.length > 8) fail(`${path}.conditions`, 'cannot contain more than 8 conditions');
 return {id, name, enabled: object.enabled, conditions, effects};
}

/** Validate and deeply clone an authored advanced check definition. */
export function validateAdvanced(value: unknown, statIds?: Iterable<string>): AdvancedCheck {
 const object = recordAt(value, '$.advanced');
 exactKeys(object, ['faces', 'reroll', 'explode', 'selection', 'cancellation', 'critical', 'rules', 'defender', 'modifiers'], '$.advanced');
 const ids = statIds === undefined ? undefined : new Set(statIds);
 const result: AdvancedCheck = {};
 if (object.faces !== undefined) {
  const faces = arrayAt(object.faces, '$.advanced.faces');
  if (faces.length < 2) fail('$.advanced.faces', 'must contain at least 2 faces');
  if (faces.length > 100) fail('$.advanced.faces', 'cannot contain more than 100 faces');
  result.faces = faces.map((face, index) => finiteAt(face, `$.advanced.faces[${index}]`));
 }
 if (object.reroll !== undefined) result.reroll = parseFaceEffect(object.reroll, '$.advanced.reroll');
 if (object.explode !== undefined) result.explode = parseFaceEffect(object.explode, '$.advanced.explode');
 if (object.selection !== undefined) result.selection = parseSelection(object.selection, '$.advanced.selection');
 if (object.cancellation !== undefined) result.cancellation = parseCancellation(object.cancellation, '$.advanced.cancellation');
 if (object.critical !== undefined) result.critical = parseCritical(object.critical, '$.advanced.critical');
 if (object.modifiers !== undefined) {
  const modifiers = arrayAt(object.modifiers, '$.advanced.modifiers');
  if (modifiers.length > 16) fail('$.advanced.modifiers', 'cannot contain more than 16 modifiers');
  const idsSeen = new Set<string>();
  result.modifiers = modifiers.map((modifier, index) => {
   const parsed = parseModifier(modifier, index, ids);
   if (idsSeen.has(parsed.id)) fail(`$.advanced.modifiers[${index}].id`, `duplicate modifier id "${parsed.id}"`);
   idsSeen.add(parsed.id);
   return parsed;
  });
 }
 if (object.defender !== undefined) result.defender = parseDefender(object.defender, '$.advanced.defender');
 if (object.rules !== undefined) {
  const rules = arrayAt(object.rules, '$.advanced.rules');
  if (rules.length > 32) fail('$.advanced.rules', 'cannot contain more than 32 rules');
  const idsSeen = new Set<string>();
  const namesSeen = new Set<string>();
  result.rules = rules.map((rule, index) => {
   const parsed = parseRule(rule, index, ids);
   if (idsSeen.has(parsed.id)) fail(`$.advanced.rules[${index}].id`, `duplicate rule id "${parsed.id}"`);
   if (namesSeen.has(parsed.name)) fail(`$.advanced.rules[${index}].name`, `duplicate rule name "${parsed.name}"`);
   idsSeen.add(parsed.id); namesSeen.add(parsed.name);
   return parsed;
  });
 }
 return result;
}
