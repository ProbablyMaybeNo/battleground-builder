/** What a mechanic says in words, what depends on it, and how to copy it. */
import { hasAdvancedRules } from './exactOdds';
import type { ContentDocument } from './content';
import type { MilestoneConfiguration } from './milestoneDefinitions';
import type { Mechanic } from './mechanics';
import type { StatBinding } from './statBindings';

const signed = (value: number) => value < 0 ? `− ${Math.abs(value)}` : `+ ${value}`;
const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? '' : /s$/.test(word) ? 'es' : 's'}`;

const targetPhrase = (mechanic: Mechanic) => ({
  '>=': `${mechanic.target} or more`, '>': `more than ${mechanic.target}`, '<=': `${mechanic.target} or less`, '<': `less than ${mechanic.target}`,
  '==': `exactly ${mechanic.target}`, '!=': `anything except ${mechanic.target}`, opposed: '',
})[mechanic.goal];

function bindingPhrase(binding: StatBinding, statName: (id: string) => string): string {
  const owner = binding.source === 'actor' ? 'acting unit' : 'target unit';
  const times = Math.abs(binding.multiplier) === 1 ? '' : `${Math.abs(binding.multiplier)} × `;
  const what = `${times}the ${owner}’s ${statName(binding.statId)}`;
  const where = { modifier: 'the total', target: 'the target number', count: 'the number of dice', defenderModifier: 'the opponent’s total' }[binding.applyTo];
  return binding.multiplier < 0 ? `Subtract ${what} from ${where}.` : `Add ${what} to ${where}.`;
}

/** A plain-language description of the whole rule, for reading rather than parsing. */
export function summariseMechanic(mechanic: Mechanic, statName: (id: string) => string = () => 'a missing stat'): string {
  const dice = `${mechanic.count}d${mechanic.sides}`;
  const roll = mechanic.mode === 'keep_highest' ? `Roll ${dice} and keep the highest` : mechanic.mode === 'keep_lowest' ? `Roll ${dice} and keep the lowest` : `Roll ${dice}`;
  const fixed = mechanic.mode === 'count_successes' || !mechanic.modifier ? '' : `, ${mechanic.modifier > 0 ? 'add' : 'subtract'} ${Math.abs(mechanic.modifier)}`;
  const sentences: string[] = [];
  if (mechanic.mode === 'count_successes') sentences.push(`${roll}; each die of ${mechanic.poolThreshold} or more is a success. You need ${plural(mechanic.target, 'success')}.`);
  else if (mechanic.goal === 'opposed') {
    const other = `${mechanic.defenderCount}d${mechanic.defenderSides}${mechanic.defenderModifier ? ` ${signed(mechanic.defenderModifier)}` : ''}`;
    sentences.push(`${roll}${fixed}, and beat the opponent’s ${other}. Ties go to the ${mechanic.ties === 'attacker' ? 'acting unit' : 'opponent'}.`);
  } else sentences.push(`${roll}${fixed}, and succeed on ${targetPhrase(mechanic)}.`);
  for (const binding of mechanic.bindings ?? []) sentences.push(bindingPhrase(binding, statName));
  if (mechanic.rerollOnes) sentences.push('Reroll each 1 once.');
  if (mechanic.explodeMax) sentences.push(`Each ${mechanic.sides} adds one more die.`);
  if (mechanic.autoFailLowest) sentences.push('A natural 1 always fails.');
  if (mechanic.autoPassHighest) sentences.push(`A natural ${mechanic.sides} always succeeds.`);
  const modifiers = mechanic.advanced?.modifiers?.filter(item => item.enabled) ?? [];
  if (modifiers.length) sentences.push(`${plural(modifiers.length, 'custom modifier')} can change it: ${modifiers.map(item => item.name).join(', ')}.`);
  if (hasAdvancedRules({ ...mechanic, advanced: { ...mechanic.advanced, modifiers: undefined } })) sentences.push('Advanced dice rules also apply.');
  return sentences.join(' ');
}

/** The short line under a name in the list. */
export function mechanicMeta(mechanic: Mechanic): string {
  const modifier = mechanic.mode === 'count_successes' || !mechanic.modifier ? '' : ` ${signed(mechanic.modifier)}`;
  const goal = mechanic.goal === 'opposed' ? 'head to head' : mechanic.mode === 'count_successes' ? `${plural(mechanic.target, 'success')}` : `target ${mechanic.target}`;
  return `${mechanic.count}d${mechanic.sides}${modifier} · ${goal}`;
}

export function duplicateMechanic(mechanic: Mechanic, existing: Mechanic[], id: string = crypto.randomUUID()): Mechanic {
  const base = `${mechanic.name.slice(0, 180)} copy`;
  let name = base;
  for (let index = 2; existing.some(item => item.name === name); index++) name = `${base} ${index}`;
  return { ...structuredClone(mechanic), id, name };
}

export type CheckSlot = 'attack' | 'hacking';
export type BattleChecks = Partial<Record<CheckSlot, string>>;
export const CHECK_NAMES: Record<CheckSlot, string> = { attack: 'Attack check', hacking: 'Hacking check' };

export type Dependant =
  | { kind: 'equipment'; key: string; label: string; detail: string; entryId: string }
  | { kind: 'game-system' | 'setup-package'; key: string; label: string; detail: string }
  | { kind: 'battle-choice'; key: string; label: string; detail: string; slot: CheckSlot };

export interface DependencySources {
  content: Pick<ContentDocument, 'equipment'>;
  /** The saved Library → Game system package. */
  gameSystem?: MilestoneConfiguration;
  /** A package authored for the kept setup, used only while no game-system package exists. */
  setupPackage?: MilestoneConfiguration;
  battleChecks?: BattleChecks;
}

const packageUses = (pack: MilestoneConfiguration | undefined, id: string) =>
  pack?.system.mechanics.filter(entry => (entry.value as Partial<Mechanic> | undefined)?.id === id) ?? [];

/**
 * Everything that still points at this mechanic and can be changed by the user. Saved battles and
 * setups hold frozen copies, so they are not listed.
 */
export function mechanicDependants(id: string, sources: DependencySources): Dependant[] {
  const found: Dependant[] = [];
  for (const item of sources.content.equipment ?? []) if (item.weapon?.check?.id === id)
    found.push({ kind: 'equipment', key: `equipment:${item.id}`, label: item.name, detail: 'Weapon attack check in Library → Equipment', entryId: item.id });
  for (const entry of packageUses(sources.gameSystem, id))
    found.push({ kind: 'game-system', key: `game-system:${entry.id}`, label: `${entry.name} · ${sources.gameSystem!.name}`, detail: 'Saved package in Library → Game system' });
  if (!sources.gameSystem) for (const entry of packageUses(sources.setupPackage, id))
    found.push({ kind: 'setup-package', key: `setup-package:${entry.id}`, label: `${entry.name} · ${sources.setupPackage!.name}`, detail: 'Package authored for the kept battle setup. Saving a package in Library → Game system replaces it.' });
  for (const slot of ['attack', 'hacking'] as const) if (sources.battleChecks?.[slot] === id)
    found.push({ kind: 'battle-choice', key: `battle:${slot}`, label: `${CHECK_NAMES[slot]} for the next battle`, detail: 'Chosen here for Battle setup', slot });
  return found;
}
