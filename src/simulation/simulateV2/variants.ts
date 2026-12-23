import { diceTypes, letters, type Mechanic, type SequenceSetup, type VariantSpread, type VariantTarget, type VariantValue } from './types';

export interface Variable extends VariantTarget {
  label: string;
  value: VariantValue;
  min?: number;
  max?: number;
  integer?: boolean;
}

export function activeSteps(sequence: SequenceSetup['sequence'], mechanics: Mechanic[]) {
  return sequence.map(step => {
    const mechanic = mechanics.find(m => m.id === step.mechanicId);
    if (!mechanic) throw Error('A step is missing its mechanic.');
    return { ...mechanic, modifiers: mechanic.modifiers.filter(m => step.activeModifierIds.includes(m.id)) };
  });
}

export function variables(steps: Mechanic[]) {
  const options: Variable[] = [];
  steps.forEach((m, stepIndex) => {
    const add = (path: Variable['path'], label: string, value: VariantValue, min?: number, max?: number, integer = false) =>
      options.push({ stepIndex, path, label: `Step ${stepIndex + 1} · ${label}`, value, min, max, integer });
    if (m.target?.kind === 'gte') add('target.value', 'Target Number', m.target.value);
    add('diceCount', 'Dice count', m.diceCount, 1, 20, true);
    add('diceType', 'Dice type', m.diceType);
    for (const mod of m.modifiers) {
      const prefix = `modifier:${mod.id}.` as const;
      const label = mod.label || mod.type.replaceAll('_', ' ');
      switch (mod.type) {
        case 'flat_bonus': add(`${prefix}value`, label, mod.value); break;
        case 'target_shift': add(`${prefix}delta`, label, mod.delta); break;
        case 'extra_dice': add(`${prefix}count`, label, mod.count, 1, undefined, true); break;
        case 'reroll': add(`${prefix}maxRerolls`, label, mod.maxRerolls, 1, undefined, true); break;
        case 'exploding': add(`${prefix}on`, label, mod.on === 'max' ? Number(m.diceType.slice(1)) : mod.on, 1, undefined, true); break;
        case 'auto_pass_fail': add(`${prefix}onNatural`, label, mod.onNatural, 1, undefined, true); break;
      }
      if (mod.trigger?.kind === 'range_gt') add(`${prefix}trigger.inches`, label + ' range', mod.trigger.inches, 0);
      if (mod.trigger?.kind === 'near_terrain') add(`${prefix}trigger.withinInches`, label + ' proximity', mod.trigger.withinInches, 0);
    }
  });
  return options;
}

export function matches(a: VariantTarget, b?: VariantTarget | null) {
  return a.stepIndex === b?.stepIndex && a.path === b.path;
}

export function validValue(option: Variable, value: VariantValue) {
  return typeof option.value === 'string' ? typeof value === 'string' && diceTypes.includes(value)
    : typeof value === 'number' && Number.isFinite(value) && (!option.integer || Number.isSafeInteger(value))
      && value >= (option.min ?? -Infinity) && value <= (option.max ?? Infinity);
}

export function nextValue(option: Variable, used: VariantValue[]): VariantValue {
  const start = option.value;
  if (typeof start === 'string') {
    for (let i = 0; i < diceTypes.length; i++) {
      const candidate = diceTypes[(diceTypes.indexOf(start) + i) % diceTypes.length];
      if (!used.includes(candidate)) return candidate;
    }
    return start;
  }
  for (const direction of [1, -1]) {
    for (let i = 0; i <= used.length; i++) {
      const candidate = start + direction * i;
      if (!used.includes(candidate) && validValue(option, candidate)) return candidate;
    }
  }
  return start;
}

export function spreadFor(option?: Variable, values: VariantValue[] = [], enabled = true): VariantSpread {
  if (!option) return { enabled: false, target: null, variants: [] };
  const items = values.slice(0, 5);
  while (items.length < 2) items.push(nextValue(option, items));
  return {
    enabled, target: { stepIndex: option.stepIndex, path: option.path },
    variants: items.map((value, i) => ({ id: letters[i], isBaseline: i === 0, value })),
  };
}

export function restoreSpread(steps: Mechanic[], spread?: VariantSpread) {
  const options = variables(steps);
  const option = options.find(o => matches(o, spread?.target));
  if (!option || !Array.isArray(spread?.variants) || !spread.variants.every(v => validValue(option, v?.value)))
    return spreadFor(options[0], [], false);
  return spreadFor(option, spread.variants.map(v => v.value), spread.enabled === true);
}

export function override(steps: Mechanic[], target: VariantTarget, value: VariantValue) {
  const option = variables(steps).find(o => matches(o, target));
  if (!option || !validValue(option, value)) throw Error('Check the selected variable and variant values.');
  const result = steps.map(step => structuredClone(step));
  const m = result[target.stepIndex];
  const path = target.path;
  if (path === 'diceType' && typeof value === 'string') m.diceType = value;
  else if (typeof value === 'number') {
    if (path === 'diceCount') m.diceCount = value;
    else if (path === 'target.value') m.target = { kind: 'gte', value };
    else for (const mod of m.modifiers) {
      const prefix = `modifier:${mod.id}.`;
      if (mod.type === 'flat_bonus' && path === prefix + 'value') mod.value = value;
      if (mod.type === 'target_shift' && path === prefix + 'delta') mod.delta = value;
      if (mod.type === 'extra_dice' && path === prefix + 'count') mod.count = value;
      if (mod.type === 'reroll' && path === prefix + 'maxRerolls') mod.maxRerolls = value;
      if (mod.type === 'exploding' && path === prefix + 'on') mod.on = value;
      if (mod.type === 'auto_pass_fail' && path === prefix + 'onNatural') mod.onNatural = value;
      if (mod.trigger?.kind === 'range_gt' && path === prefix + 'trigger.inches') mod.trigger.inches = value;
      if (mod.trigger?.kind === 'near_terrain' && path === prefix + 'trigger.withinInches') mod.trigger.withinInches = value;
    }
  }
  return result;
}
