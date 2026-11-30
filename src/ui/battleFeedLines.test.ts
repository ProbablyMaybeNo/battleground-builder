import {describe, expect, it} from 'vitest';
import {compactBattleFeedLines} from './battleFeedLines';
import {battleExample} from '../simulation/battleExample';
import {defaultBattleRules, executeBattleAction, startBattle} from '../simulation/battleRuntime';
import {referenceMechanics} from '../simulation/mechanics';
import type {BattleCheckResolver} from '../simulation/battleRuntimeTypes';
import type {CheckRun} from '../simulation/mechanics';

/** Opposed higher-wins rule, including the authored tie owner. A 6 is not an automatic success. */
function opposedSuccess(actor: number, defender: number, ties: 'attacker' | 'defender') {
  return actor === defender ? ties === 'attacker' : actor > defender;
}

function opposedCheck(actor: number, defender: number, ties: 'attacker' | 'defender'): CheckRun {
  const success = opposedSuccess(actor, defender, ties);
  const margin = actor - defender;
  return {
    schema: 'nexus.check_run', version: 1,
    engine: {name: 'test', version: '1', source_hash: 'test'}, seed: 1,
    initial_state: {score: 0, successes: 0}, events: [], final_state: {score: actor, successes: success ? 1 : 0},
    commands: [{type: 'resolve_check', spec: {opposed: {ties}}}],
    manual: [actor, defender],
    result: {
      rolls: [actor], kept: [actor], score: actor, success, margin,
      audit: {
        defender: {rolls: [defender], kept: [defender], score: defender},
        advanced: {steps: [
          `original rolls: [${actor}]`,
          `comparison: score ${actor}, margin ${margin}, success ${success ? 'True' : 'False'}`,
          'rules: 0 applied',
        ], ruleResults: [{name: 'mark', applied: false, reason: 'not met'}]},
      },
    },
    board_hash: 'board', board_counts: {structures: 0, elements: 0, markers: 0},
  } as unknown as CheckRun;
}

function plainCheck(rolls: number[], score: number, success: boolean, advanced = false): CheckRun {
  return {
    schema: 'nexus.check_run', version: 1,
    engine: {name: 'test', version: '1', source_hash: 'test'}, seed: 1,
    initial_state: {score: 0, successes: 0}, commands: [], events: [], final_state: {score, successes: success ? 1 : 0},
    manual: rolls,
    result: {
      rolls, kept: rolls, score, success, margin: success ? 1 : -1,
      audit: advanced ? {advanced: {steps: [`original rolls: [${rolls.join(', ')}]`, `comparison: score ${score}, margin ${success ? 1 : -1}, success ${success ? 'True' : 'False'}`, 'rules: 0 applied']}} : {},
    },
    board_hash: 'board', board_counts: {structures: 0, elements: 0, markers: 0},
  } as unknown as CheckRun;
}

async function attackWith(check: CheckRun, attack: ReturnType<typeof referenceMechanics>[number] = referenceMechanics()[2]) {
  const setup = battleExample();
  const rules = defaultBattleRules(setup);
  rules.attack = structuredClone(attack);
  rules.armorStatId = 'armor';
  const runtime = startBattle(setup, rules, 42);
  const actor = runtime.setup.units.find(unit => unit.teamId === runtime.teamOrder[0])!;
  const target = runtime.setup.units.find(unit => unit.teamId !== actor.teamId)!;
  const resolver: BattleCheckResolver = async () => structuredClone(check);
  const next = await executeBattleAction(runtime, {type: 'attack', actorId: actor.id, targetId: target.id, mode: 'ranged', manualRolls: check.manual}, resolver);
  const event = next.events.at(-1)!;
  return {event, lines: compactBattleFeedLines(event), text: compactBattleFeedLines(event).join('\n')};
}

describe('compact battle feed', () => {
  it('keeps actor roll, opponent roll, and the comparison for an opposed attack', async () => {
    const hit = await attackWith(opposedCheck(6, 1, 'defender'));
    expect(hit.event.details.join('\n')).toContain('Opponent dice: 1; score 1.');
    expect(hit.event.details.join('\n')).toContain('comparison: score 6, margin 5, success True');
    expect(hit.event.details.join('\n')).toContain('Hit for 1 damage (armor 0, penetration 0).');
    expect(hit.text).toContain('Success · Roll 6 vs 1');
    expect(hit.text).toContain('Opponent dice: 1; score 1.');
    expect(hit.text).toContain('comparison: score 6, margin 5, success True');
    expect(hit.text).toContain('Manual dice: 6; score 6; success.');
    expect(hit.lines.some(line => /^Success · Roll \d+$/.test(line))).toBe(false);
    expect(hit.text).not.toContain('rules: 0 applied');
    expect(hit.text).not.toContain('mark: not met.');
  });

  it('follows the opposed tie rule instead of treating a 6 as a roll-under or roll-over success', async () => {
    const defenderTie = await attackWith(opposedCheck(6, 6, 'defender'));
    expect(opposedSuccess(6, 6, 'defender')).toBe(false);
    expect(defenderTie.text).toContain('Failure · Roll 6 vs 6');
    expect(defenderTie.text).toContain('Tie goes to the opponent.');
    expect(defenderTie.text).toContain('comparison: score 6, margin 0, success False');
    expect(defenderTie.text).not.toContain('Hit for');

    const attackerTie = await attackWith(opposedCheck(6, 6, 'attacker'));
    expect(opposedSuccess(6, 6, 'attacker')).toBe(true);
    expect(attackerTie.text).toContain('Success · Roll 6 vs 6');
    expect(attackerTie.text).toContain('Tie goes to the acting unit.');
    expect(attackerTie.text).toContain('Hit for 1 damage (armor 0, penetration 0).');

    const defenderLoses = await attackWith(opposedCheck(6, 2, 'defender'));
    expect(defenderLoses.text).toContain('Success · Roll 6 vs 2');
    expect(defenderLoses.text).toContain('Opponent dice: 2; score 2.');
  });

  it('keeps the damage line when later audit lines would otherwise replace it', async () => {
    const summed = referenceMechanics()[0];
    const hit = await attackWith(plainCheck([6, 5], 11, true, true), summed);
    expect(hit.event.details.at(-1)).toMatch(/^Manual dice:/);
    expect(hit.event.details.some(detail => detail === 'rules: 0 applied')).toBe(true);
    expect(hit.text).toContain('Success · Roll 11');
    expect(hit.text).toContain('Manual dice: 6, 5; score 11; success.');
    expect(hit.text).toContain('comparison: score 11, margin 1, success True');
    expect(hit.text).toContain('Hit for 1 damage (armor 0, penetration 0).');
    expect(hit.text).not.toContain('rules: 0 applied');
    expect(hit.text).not.toContain('Opponent');
  });

  it('still reads summed roll-over and success-pool checks without an opponent', async () => {
    const pool = referenceMechanics()[1];
    const miss = await attackWith(plainCheck([6, 1, 1, 6, 3], 2, false, true), pool);
    expect(miss.text).toContain('Failure · Roll 2');
    expect(miss.text).toContain('Manual dice: 6, 1, 1, 6, 3; score 2; failure.');
    expect(miss.text).toContain('comparison: score 2, margin -1, success False');
    expect(miss.text).toContain('The attack check failed.');
    expect(miss.text).not.toContain('Opponent');
    expect(miss.text).not.toContain('rules: 0 applied');

    const plain = await attackWith(plainCheck([4], 4, true, false), referenceMechanics()[0]);
    expect(plain.lines[0]).toBe('Success · Roll 4');
    expect(plain.text).toContain('Manual dice: 4; score 4; success.');
    expect(plain.text).toContain('Hit for 1 damage (armor 0, penetration 0).');
  });

  it('keeps checked milestone outcomes that the attack allowlist does not name', () => {
    const check = plainCheck([6], 6, true, true);
    const area = compactBattleFeedLines({
      seq: 1, round: 1, teamId: 'cyan', action: 'authored', summary: 'authored resolved.', check,
      details: [
        'circle 3 inches / 1 affected',
        'amber:unit:1 received 1 area damage (fixed damage, multiplier 1.00).',
        'Amber Scout must resolve morale after damage.',
        'Area resolution complete.',
        'rules: 0 applied',
        'Seeded dice: 6; score 6; success.',
      ],
    });
    const areaText = area.join('\n');
    expect(areaText).toContain('Success · Roll 6');
    expect(areaText).toContain('amber:unit:1 received 1 area damage (fixed damage, multiplier 1.00).');
    expect(areaText).toContain('Amber Scout must resolve morale after damage.');
    expect(areaText).toContain('Area resolution complete.');
    expect(areaText).not.toContain('rules: 0 applied');

    const move = compactBattleFeedLines({
      seq: 2, round: 1, teamId: 'cyan', action: 'advancedMove', summary: 'advancedMove resolved.',
      check: plainCheck([1], 1, false, true),
      details: [
        'Climb check failed; Scout fell 2.00 inches and received 1 damage.',
        'Scout must resolve morale after damage.',
        'Climb failed under the authored failure policy for 2 AP; path 4.00 inches, ascent 1.00, descent 0.00.',
        'rules: 0 applied',
        'Seeded dice: 1; score 1; failure.',
      ],
    });
    const moveText = move.join('\n');
    expect(moveText).toContain('Failure · Roll 1');
    expect(moveText).toContain('Climb check failed; Scout fell 2.00 inches and received 1 damage.');
    expect(moveText).toContain('Scout must resolve morale after damage.');
    expect(moveText).toContain('Climb failed under the authored failure policy for 2 AP; path 4.00 inches, ascent 1.00, descent 0.00.');
    expect(moveText).not.toContain('rules: 0 applied');
  });
});
