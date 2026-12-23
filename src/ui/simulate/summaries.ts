import { rollModes, type BoardTrigger, type Mechanic, type Modifier } from '../../simulation/simulateV2/types';

export function diceSummary({ diceCount, diceType, rollMode, target }: Mechanic) {
  const rule = target?.kind === 'gte' ? ' ≥ ' + target.value
    : target?.kind === 'lte_stat' ? ' ≤ ' + target.statId : target?.kind === 'opposed' ? ' opposed' : '';
  return diceCount + diceType + ' ' + rollModes[rollMode].toLowerCase() + rule;
}

const signed = (n: number) => n > 0 ? '+' + n : String(n);

export function effectSummary(m: Modifier) {
  switch (m.type) {
    case 'flat_bonus': return signed(m.value);
    case 'extra_dice': return '+' + m.count + (m.count === 1 ? ' die' : ' dice') + (m.keep ? ', keep ' + m.keep : '');
    case 'reroll': return 'Re-roll ' + (m.condition === 'ones' ? '1s' : m.condition) + (m.maxRerolls > 1 ? ' ×' + m.maxRerolls : '');
    case 'advantage': return m.keep === 'highest' ? 'Advantage' : 'Disadvantage';
    case 'exploding': return 'Explode on ' + m.on;
    case 'target_shift': return 'Target ' + signed(m.delta);
    case 'auto_pass_fail': return 'Auto-' + m.outcome + ' on ' + m.onNatural;
  }
}

export function triggerSummary(t?: BoardTrigger) {
  if (t?.kind === 'near_terrain') return 'Near ' + t.tag + ' ≤ ' + t.withinInches + '"';
  if (t?.kind === 'range_gt') return 'Range > ' + t.inches + '"';
}
