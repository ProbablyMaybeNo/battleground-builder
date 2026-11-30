import type {BattleEvent} from '../simulation/battleRuntimeTypes';

const AP_SPEND = /spends .* AP/;
const ACTOR_DICE = /^(Manual|Seeded) dice:/;
const DAMAGE = /^Hit for \d+ damage\b|takes \d+ area damage\b/;
const STATUS = /^(The attack check failed\.|The shared area attack check failed\.|Hack check failed|Terminal hacked|Objective captured|Interaction |Moved |Dangerous terrain)/;

interface DefenderAudit {rolls?: number[]; kept?: number[]; score?: number}

function defenderOf(event: BattleEvent): DefenderAudit | undefined {
  const defender = event.check?.result.audit.defender;
  if (!defender || typeof defender !== 'object') return undefined;
  return defender as DefenderAudit;
}

function tieOwner(event: BattleEvent): 'attacker' | 'defender' | undefined {
  const spec = event.check?.commands?.[0]?.spec as {opposed?: {ties?: unknown}} | undefined;
  const ties = spec?.opposed?.ties;
  return ties === 'attacker' || ties === 'defender' ? ties : undefined;
}

/**
 * Lines shown in the compact Battle feed. Opponent dice, the comparison, and
 * applied damage stay even when later audit lines (such as "rules: 0 applied")
 * would otherwise crowd them out of a trailing slice.
 */
export function compactBattleFeedLines(event: BattleEvent): string[] {
  const details = event.details.filter(detail => !AP_SPEND.test(detail));
  const check = event.check;
  const defender = defenderOf(event);
  const lines: string[] = [];
  if (check && defender && typeof defender.score === 'number') {
    const actorRolls = check.result.rolls.length ? check.result.rolls.join(', ') : String(check.result.score);
    const opponentRolls = defender.rolls ?? defender.kept ?? [];
    const opponentText = opponentRolls.length ? opponentRolls.join(', ') : String(defender.score);
    lines.push(`${check.result.success ? 'Success' : 'Failure'} · Roll ${actorRolls} vs ${opponentText}`);
    lines.push(details.find(detail => detail.startsWith('Opponent dice:')) ?? `Opponent dice: ${opponentText}; score ${defender.score}.`);
    lines.push(details.find(detail => detail.startsWith('comparison:')) ?? `comparison: score ${check.result.score} vs ${defender.score}, margin ${check.result.margin}, success ${check.result.success}`);
    if (check.result.score === defender.score) {
      const ties = tieOwner(event);
      lines.push(ties === 'attacker' ? 'Tie goes to the acting unit.' : ties === 'defender' ? 'Tie goes to the opponent.' : 'Tie follows the authored tie rule.');
    }
  } else if (check) {
    lines.push(`${check.result.success ? 'Success' : 'Failure'} · Roll ${check.result.score}`);
    const comparison = details.find(detail => detail.startsWith('comparison:'));
    if (comparison) lines.push(comparison);
  }
  if (!check) return details.slice(-2);
  const actor = details.find(detail => ACTOR_DICE.test(detail));
  if (actor && !lines.includes(actor)) lines.push(actor);
  for (const detail of details) if (DAMAGE.test(detail) && !lines.includes(detail)) lines.push(detail);
  const status = details.find(detail => STATUS.test(detail));
  if (status && !lines.includes(status)) lines.push(status);
  return lines;
}
