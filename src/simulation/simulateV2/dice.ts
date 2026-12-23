import { rects, type Board } from '../../domain/model';
import type { BoardTrigger, Mechanic, Point } from './types';

export interface Engagement {
  board: Board;
  attacker: Point;
  target: Point;
  stats: Record<string, number>;
}

export function triggered(t: BoardTrigger | undefined, ctx: Engagement) {
  if (!t || t.kind === 'always') return true;
  const { attacker, target } = ctx;
  if (t.kind === 'range_gt') return Math.hypot(target.x - attacker.x, target.y - attacker.y) > t.inches;
  const tag = t.tag.trim().toLowerCase();
  // Board Builder stores terrain kinds, names and rules links rather than a separate tags array.
  return ctx.board.structures.some(s => {
    const tags = [s.type, s.name, s.symbol, s.rules?.cardId, s.rules?.parameters?.tag, ...s.rulesLinks ?? []];
    return tags.some(v => typeof v === 'string' && v.trim().toLowerCase() === tag)
      && rects(s).some(r => Math.hypot(
        Math.max(0, r.x - attacker.x, attacker.x - r.x - r.w),
        Math.max(0, r.y - attacker.y, attacker.y - r.y - r.d),
      ) <= t.withinInches);
  });
}

export function resolveDice(m: Mechanic, ctx: Engagement, random: () => number) {
  const mods = m.modifiers.filter(mod => triggered(mod.trigger, ctx));
  const sides = Number(m.diceType.slice(1));
  const die = () => 1 + Math.floor(random() * sides);
  let bonus = 0, shift = 0;
  for (const mod of mods) {
    if (mod.type === 'flat_bonus') bonus += mod.value;
    if (mod.type === 'target_shift') shift += mod.delta;
  }
  const rule = m.target ?? { kind: 'none' };
  const under = rule.kind === 'lte_stat';
  // Named stats use the attacker's profile. A numeric stat is a literal threshold.
  const stat = under ? ctx.stats[rule.statId] ?? ctx.stats[rule.statId.toLowerCase()] ?? Number(rule.statId) : 0;
  if (!Number.isFinite(stat)) throw Error(`Unknown stat “${under ? rule.statId : ''}”. Use HP, move, range or a number.`);
  const threshold = (rule.kind === 'gte' ? rule.value : under ? stat : sides / 2 + 1) + shift;
  const meets = (n: number) => under ? n <= threshold : n >= threshold;
  const score = (rolls: number[]) => {
    switch (m.rollMode) {
      case 'sum': return rolls.reduce((a, b) => a + b, 0);
      case 'keep_highest': return Math.max(...rolls);
      case 'keep_lowest': return Math.min(...rolls);
      case 'count_successes': return rolls.filter(meets).length;
      case 'pool': return under ? Math.min(...rolls) : Math.max(...rolls);
    }
  };
  const base = () => Array.from({ length: m.diceCount }, die);
  const opposed = rule.kind === 'opposed' ? score(base()) + shift : 0;
  const passes = (value: number) => rule.kind === 'none' || (rule.kind === 'opposed'
    ? value > opposed : m.rollMode === 'count_successes' ? value > 0 : meets(value));

  let rolls = base();
  for (const mod of mods) {
    if (mod.type === 'advantage') {
      const other = base();
      if (mod.keep === 'highest' ? score(other) > score(rolls) : score(other) < score(rolls)) rolls = other;
    }
    if (mod.type === 'extra_dice') {
      if (mod.count > 1000) throw Error('Use at most 1,000 extra dice per modifier.');
      const keep = rolls.length;
      for (let i = 0; i < mod.count; i++) rolls.push(die());
      if (mod.keep) rolls = rolls.sort((a, b) => mod.keep === 'highest' ? b - a : a - b).slice(0, keep);
    }
  }
  for (const mod of mods) {
    if (mod.type !== 'reroll') continue;
    if (mod.maxRerolls > 1000) throw Error('Use at most 1,000 re-rolls per modifier.');
    for (let i = 0; i < mod.maxRerolls; i++) {
      if (mod.condition === 'fails' && passes(score(rolls) + bonus)) break;
      if (mod.condition === 'ones' && !rolls.includes(1)) break;
      rolls = rolls.map(n => mod.condition === 'ones' && n !== 1 ? n : die());
    }
  }
  const explode = mods.filter(mod => mod.type === 'exploding').map(mod => mod.on === 'max' ? sides : mod.on);
  // Bound pathological chains (including modifiers covering every face).
  if (explode.length) {
    const limit = rolls.length + 100;
    for (let i = 0; i < rolls.length && rolls.length < limit; i++) if (explode.includes(rolls[i])) rolls.push(die());
  }
  const value = score(rolls) + bonus;
  const auto = mods.find(mod => mod.type === 'auto_pass_fail' && rolls.includes(mod.onNatural));
  return { value, rolls, passed: auto?.type === 'auto_pass_fail' ? auto.outcome === 'pass' : passes(value) };
}

export function resolveSequence(steps: Mechanic[], ctx: Engagement, random: () => number, passes: number[]) {
  for (let i = 0; i < steps.length; i++) {
    if (!resolveDice(steps[i], ctx, random).passed) return false;
    passes[i]++;
  }
  return true;
}
