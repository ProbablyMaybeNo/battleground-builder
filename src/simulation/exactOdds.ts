/**
 * Exact odds for the checks the plain dice engine resolves, computed in the browser so the result can
 * follow every edit. It mirrors `simulation/vendor/sim_core/resolution.py`; `exactOdds.test.ts` compares
 * the two by walking every possible roll. Advanced rules are not mirrored: they are estimated instead.
 */
import { mechanicSpec, type Comparison, type Mechanic } from './mechanics';

/** One bar of the score histogram: how often this score happens, split into passes and fails. */
export interface ScoreOdds { score: number; pass: number; fail: number }
export type ExactOdds =
  | { status: 'exact'; chance: number; scores: ScoreOdds[] }
  /** Too much work to redo on every edit, or rules only the engine resolves. */
  | { status: 'estimate'; reason: string }
  | { status: 'invalid'; reason: string };

/** Rough ceiling on inner-loop steps, chosen to stay well inside a frame or two. */
const WORK_LIMIT = 4_000_000;
const MAX_SIDES = 1000;

type Distribution = Map<number, number>;
const add = (into: Distribution, value: number, p: number) => into.set(value, (into.get(value) ?? 0) + p);

export const compareScore = (score: number, op: Comparison, target: number): boolean =>
  op === '>=' ? score >= target : op === '>' ? score > target : op === '<=' ? score <= target : op === '<' ? score < target : op === '==' ? score === target : score !== target;

export const hasAdvancedRules = (mechanic: Mechanic): boolean => Boolean(mechanic.advanced && Object.values(mechanic.advanced).some(value => value !== undefined));

/** The value of one die that first showed `face`, after an optional explosion. */
function settled(face: number, sides: number, explode: boolean, p: number, into: Distribution) {
  if (explode && face === sides) for (let extra = 1; extra <= sides; extra++) add(into, face + extra, p / sides);
  else add(into, face, p);
}

/** One die's total: an original 1 may be rerolled once, then a maximum may add one more die. */
function dieTotals(sides: number, reroll: boolean, explode: boolean): Distribution {
  const out: Distribution = new Map();
  for (let face = 1; face <= sides; face++) {
    if (reroll && face === 1) for (let again = 1; again <= sides; again++) settled(again, sides, explode, 1 / sides / sides, out);
    else settled(face, sides, explode, 1 / sides, out);
  }
  return out;
}

/** How many successes one die contributes to a pool: 0, 1, or 2 when it explodes. */
function dieSuccesses(sides: number, threshold: number, reroll: boolean, explode: boolean): Distribution {
  const out: Distribution = new Map();
  const passing = Math.max(0, sides - Math.max(1, Math.ceil(threshold)) + 1) / sides;
  const base = (face: number, p: number) => {
    const own = face >= threshold ? 1 : 0;
    if (explode && face === sides) { add(out, own + 1, p * passing); add(out, own, p * (1 - passing)); }
    else add(out, own, p);
  };
  for (let face = 1; face <= sides; face++) {
    if (reroll && face === 1) for (let again = 1; again <= sides; again++) base(again, 1 / sides / sides);
    else base(face, 1 / sides);
  }
  return out;
}

function sumOf(die: Distribution, count: number): Distribution {
  let total: Distribution = new Map([[0, 1]]);
  for (let n = 0; n < count; n++) {
    const next: Distribution = new Map();
    for (const [a, pa] of total) for (const [b, pb] of die) add(next, a + b, pa * pb);
    total = next;
  }
  return total;
}

function extremeOf(die: Distribution, count: number, highest: boolean): Distribution {
  const values = [...die.keys()].sort((a, b) => highest ? a - b : b - a);
  const out: Distribution = new Map();
  let running = 0, previous = 0;
  for (const value of values) {
    running = Math.min(1, running + die.get(value)!);
    const cumulative = running ** count;
    add(out, value, cumulative - previous);
    previous = cumulative;
  }
  return out;
}

/** Steps needed to add `count` dice whose single-die totals span 1..`reach`. */
const sumWork = (count: number, reach: number) => count * count * reach * reach / 2;

function work(mechanic: Mechanic): number {
  const { sides, count, mode } = mechanic;
  const reach = mechanic.explodeMax ? sides * 2 : sides;
  let steps = sides * (mechanic.rerollOnes || mechanic.explodeMax ? sides : 1);
  if (mode === 'sum') steps += sumWork(count, reach);
  if (mechanic.goal === 'opposed') {
    steps += sumWork(mechanic.defenderCount, mechanic.defenderSides);
    const attacker = mode === 'sum' ? count * reach : reach;
    steps += attacker * mechanic.defenderCount * mechanic.defenderSides;
  }
  return steps;
}

/** `mechanic` must already have its stat bindings resolved. */
export function exactOdds(mechanic: Mechanic): ExactOdds {
  if (hasAdvancedRules(mechanic)) return { status: 'estimate', reason: 'Custom modifiers and advanced dice rules are estimated by running the check many times.' };
  try {
    const { advanced: _unused, ...plain } = mechanic;
    mechanicSpec(plain);
  } catch (error) { return { status: 'invalid', reason: (error as Error).message }; }
  const { sides, count, mode, goal, target, modifier } = mechanic;
  const opposed = goal === 'opposed';
  const whole = (value: number, low: number, high: number) => Number.isInteger(value) && value >= low && value <= high;
  if (!whole(sides, 1, 1_000_000) || !whole(count, 1, 20) || (opposed && (!whole(mechanic.defenderSides, 1, 1_000_000) || !whole(mechanic.defenderCount, 1, 20))))
    return { status: 'invalid', reason: 'Dice must be whole numbers, from 1 to 20 dice.' };
  if (mode === 'count_successes' && !whole(target, 1, count)) return { status: 'invalid', reason: 'Required successes must be a whole number from 1 to the dice count.' };
  if (sides > MAX_SIDES || (opposed && mechanic.defenderSides > MAX_SIDES) || work(mechanic) > WORK_LIMIT)
    return { status: 'estimate', reason: 'These dice have too many combinations to recalculate on every edit.' };

  const scores = new Map<number, ScoreOdds>();
  const record = (score: number, p: number, passShare: number) => {
    if (p <= 0) return;
    const entry = scores.get(score) ?? { score, pass: 0, fail: 0 };
    entry.pass += p * passShare; entry.fail += p * (1 - passShare);
    scores.set(score, entry);
  };

  if (mode === 'count_successes') {
    for (const [successes, p] of sumOf(dieSuccesses(sides, mechanic.poolThreshold, mechanic.rerollOnes, mechanic.explodeMax), count)) record(successes, p, successes >= target ? 1 : 0);
  } else if (mechanic.autoFailLowest || mechanic.autoPassHighest) {
    // One die: the override reads the face first rolled, before any reroll or explosion.
    for (let face = 1; face <= sides; face++) {
      const totals: Distribution = new Map();
      if (mechanic.rerollOnes && face === 1) for (let again = 1; again <= sides; again++) settled(again, sides, mechanic.explodeMax, 1 / sides, totals);
      else settled(face, sides, mechanic.explodeMax, 1, totals);
      const forced = mechanic.autoPassHighest && face === sides ? 1 : mechanic.autoFailLowest && face === 1 ? 0 : null;
      for (const [total, p] of totals) record(total + modifier, p / sides, forced ?? (compareScore(total + modifier, goal as Comparison, target) ? 1 : 0));
    }
  } else {
    const die = dieTotals(sides, mechanic.rerollOnes, mechanic.explodeMax);
    const attacker = mode === 'sum' ? sumOf(die, count) : extremeOf(die, count, mode === 'keep_highest');
    if (opposed) {
      const defender = [...sumOf(dieTotals(mechanic.defenderSides, false, false), mechanic.defenderCount)]
        .map(([total, p]) => [total + mechanic.defenderModifier, p] as const);
      for (const [total, p] of attacker) {
        const score = total + modifier;
        let wins = 0;
        for (const [other, q] of defender) if (score > other || (score === other && mechanic.ties === 'attacker')) wins += q;
        record(score, p, Math.min(1, wins));
      }
    } else for (const [total, p] of attacker) record(total + modifier, p, compareScore(total + modifier, goal as Comparison, target) ? 1 : 0);
  }
  const list = [...scores.values()].sort((a, b) => a.score - b.score);
  return { status: 'exact', chance: Math.min(1, Math.max(0, list.reduce((total, entry) => total + entry.pass, 0))), scores: list };
}

export const percent = (chance: number): string => `${(chance * 100).toFixed(1)}%`;
