import { describe, expect, it } from 'vitest';
import { emptyBoard } from '../../domain/model';
import { keyedRng, KeyedRngStream } from './keyedRng';
import { autoBindRoles, biasWarnings, createSkirmishSetup, runSkirmishSimulation, starterWinConditions, UnsupportedRuleError } from './skirmishEngine';
import type { ObjectiveRule, SkirmishSetup } from './skirmishTypes';
import type { Mechanic, Ruleset, SimulationResult } from './types';
import { validResult } from './validate';

const hit: Mechanic = { id: 'hit', isCore: true, name: 'Attack', diceCount: 1, diceType: 'd6', rollMode: 'sum', modifiers: [] };
const fail: Mechanic = { ...hit, id: 'fail', isCore: false, name: 'Check', target: { kind: 'gte', value: 10 } };
const saved = (result: SimulationResult) => ({ ...result, id: 'run', completedAt: '2026-12-26T00:00:00Z' });

function fixture() {
  const board = emptyBoard(24, 12);
  board.markers.push({ id: 'm', name: 'Beacon', type: 'objective', x: 2, y: 5, w: 2, d: 2, color: '', notes: '' });
  const rules: Ruleset = {
    id: 'r', name: 'Test', updatedAt: '2026-12-26T00:00:00Z', winConditions: starterWinConditions(),
    mechanics: [structuredClone(hit), structuredClone(fail)],
    units: (['A', 'B'] as const).map(team => ({ team, name: team, id: team, count: 1, moveInches: 0, rangeInches: 30, hp: 10 })),
  };
  const [preset] = rules.winConditions;
  const marker: ObjectiveRule = { ...preset.defaultObjective, markerId: 'm', kind: 'objective', label: 'Beacon' };
  const setup: SkirmishSetup = {
    ...createSkirmishSetup(rules, board), matches: 10, autoSwapSides: false, rounds: 1, firstTurn: 'team_a',
    objectives: [], rerollInitiativeEachRound: false,
  };
  const run = (patch: Partial<SkirmishSetup> = {}) => runSkirmishSimulation({ ...setup, ...patch }, rules, board);
  return { board, rules, setup, marker, run };
}

describe('keyed events and bindings', () => {
  it('isolates forks regardless of consumption order, key types and delimiters', () => {
    const parent = new KeyedRngStream(42, 'match', 2);
    const hit = parent.fork('hit');
    const save = keyedRng(42, 'match', 2, 'save');
    for (let i = 0; i < 20; i++) {
      expect(hit.next()).toBeLessThan(1);
      expect(parent.next()).toBeGreaterThanOrEqual(0);
    }
    const fork = parent.fork('save');
    expect([fork.next(), fork.next()]).toEqual([save(), save()]);
    expect(keyedRng(42, 'a', 1)()).not.toBe(keyedRng(42, 'a1')());
    expect(keyedRng(42, 1)()).not.toBe(keyedRng(42, '1')());
  });

  it('recognizes named roles and falls back to core for a custom attack', () => {
    const names = ['Custom', 'WOUND', 'Melee hit', 'Armor save', 'Hack', 'Break', 'Overwatch'];
    expect(autoBindRoles(names.map((name, i) => ({ ...hit, id: name, name, isCore: !i })))).toEqual({
      rangedAttack: 'Custom', damage: 'WOUND', meleeAttack: 'Melee hit', defence: 'Armor save',
      interact: 'Hack', morale: 'Break', reaction: 'Overwatch',
    });
    expect(autoBindRoles([]).rangedAttack).toBeNull();
  });
});

describe('skirmish simulation', () => {
  it('applies preset defaults to both marker types and snapshots the selected roster', async () => {
    const { rules, board } = fixture();
    board.markers.push({ ...board.markers[0], id: 't', type: 'terminal', x: 20 });
    const setup = createSkirmishSetup(rules, board);
    expect(setup).toMatchObject({ autoSwapSides: true, rounds: 4, winConditionPresetId: 'hold-hack',
      objectives: [{ trigger: 'hold_uncontested', rangeInches: 3 }, { trigger: 'interact', rangeInches: 2 }] });
    expect(setup.teams[0].spawnDepthInches).toBe(6);
    setup.objectives[1].vp = 3;
    expect(rules.winConditions[0].defaultTerminal.vp).toBe(2);
    const result = await runSkirmishSimulation(setup, rules, board);
    expect(result.skirmish.matches).toBe(100);
    expect(validResult(saved(result))).toBe(true);
  });

  it('reproduces seeded matches, all sparse layers, replay frames and partial-safe persisted results', async () => {
    const { run, rules, marker, board } = fixture();
    rules.units.forEach(u => { u.moveInches = 6; u.rangeInches = 9; u.hp = 1; });
    rules.mechanics[0].target = { kind: 'gte', value: 3 };
    board.markers[0].x = 11;
    const play = () => run({ rounds: 4, killVp: 1, objectives: [{ ...marker, trigger: 'first_touch' }], firstTurn: 'random' });
    const result = await play();
    expect(await play()).toEqual(result);
    const { skirmish: s } = result;
    expect(s.samples).toHaveLength(5);
    expect(s.heatmap.map(h => h.layer).sort()).toEqual(['hits', 'kills', 'movement', 'objectives']);
    expect(s.heatmap.every(h => h.cells.length)).toBe(true);
    expect(s.samples.every(t => t.turns === s.records[t.index].roundsPlayed && t.frames.length === t.turns + 1)).toBe(true);
    expect(validResult(saved(result))).toBe(true);
    expect(validResult(saved({ ...result, skirmish: { ...s, matches: 0 } }))).toBe(false);
    s.samples[0].frames[0].units[0].hp = -1;
    expect(validResult(saved(result))).toBe(false);
  });

  it.each(['alternating', 'igougo', 'initiative'] as const)('orders %s activations and respects the first team', async activation => {
    const { setup, run } = fixture();
    setup.teams.forEach(t => { t.roster[0].count = 3; });
    const { skirmish } = await run({ activation, firstTurn: 'team_b', rounds: 2 });
    const ids = skirmish.samples[0].frames.slice(1).map(f => f.events.map(e => e.unitId));
    expect(ids[0][0][0]).toBe('B');
    expect(ids[0]).toEqual(ids[1]);
    expect(new Set(ids[0]).size).toBe(6);
    if (activation === 'alternating') expect(ids[0]).toEqual(['B1', 'A1', 'B2', 'A2', 'B3', 'A3']);
    if (activation === 'igougo') expect(ids[0]).toEqual(['B1', 'B2', 'B3', 'A1', 'A2', 'A3']);
    if (activation === 'initiative') {
      const rerolled = await run({ activation, rounds: 3, rerollInitiativeEachRound: true });
      const orders = rerolled.skirmish.samples[0].frames.slice(1).map(f => f.events.map(e => e.unitId).join());
      expect(new Set(orders).size).toBeGreaterThan(1);
    }
  });

  it('uses passes to spread fewer activations through a round', async () => {
    const { setup, run } = fixture();
    setup.teams[0].roster[0].count = 4;
    setup.teams[1].roster[0].count = 2;
    const { skirmish } = await run({ unevenActivations: 'pass_token' });
    expect(skirmish.samples[0].frames[1].events.map(e => e.unitId)).toEqual(['A1', 'B1', 'A2', 'A3', 'B2', 'A4']);
  });

  it.each([['one_action', true, 1], ['move_plus_action', true, 1], ['two_ap', false, 1], ['two_ap', true, 2]] as const)(
    'limits %s with duplicate actions %s', async (actionBudget, allowDuplicateActions, damage) => {
      const { run } = fixture();
      const { skirmish } = await run({ actionBudget, allowDuplicateActions });
      expect(skirmish.records[0]).toMatchObject({ teamADamage: damage, teamBDamage: damage });
    });

  it.each(['hold_uncontested', 'outnumber', 'interact', 'first_touch'] as const)('scores %s once or per round', async trigger => {
    const { run, marker } = fixture();
    for (const timing of ['once', 'each_round'] as const) {
      const { skirmish: s } = await run({ rounds: 3, objectives: [{ ...marker, trigger, timing, vp: 2 }] });
      const vp = timing === 'once' ? 2 : 6;
      expect(s.perMarker[0]).toMatchObject({ avgTeamAVp: vp, avgTeamBVp: 0, contestedRounds: 0 });
      expect(s.records[0]).toMatchObject({ teamAVp: vp, teamAObjectiveVp: vp, winner: 'A', markerVp: { m: { A: vp, B: 0 } } });
    }
  });

  it('distinguishes contested control from outnumbering and disables zero-VP markers', async () => {
    const { setup, run, marker } = fixture();
    setup.teams[0].roster[0].count = 2;
    marker.rangeInches = 30;
    for (const trigger of ['hold_uncontested', 'outnumber'] as const) {
      const { skirmish } = await run({ objectives: [{ ...marker, trigger }] });
      expect(skirmish.perMarker[0]).toMatchObject({ contestedRounds: 10, avgTeamAVp: trigger === 'outnumber' ? 1 : 0 });
    }
    expect((await run({ objectives: [{ ...marker, vp: 0 }] })).skirmish.avgTeamAVp).toBe(0);
  });

  it('distinguishes an explicit auto-interact from the bound check and marker overrides', async () => {
    const { setup, run, marker } = fixture();
    setup.roleBindings.interact = 'fail';
    marker.trigger = 'interact';
    expect((await run({ objectives: [marker] })).skirmish.avgTeamAVp).toBe(0);
    for (const interactMechanicId of ['hit', null]) {
      expect((await run({ objectives: [{ ...marker, interactMechanicId }] })).skirmish.avgTeamAVp).toBe(1);
    }
  });

  it('flags each bias independently at its threshold, including fractional side deltas', () => {
    const bias = { enabled: true, normalTeamAWinRate: .5, swappedTeamAWinRate: .6, delta: .5 - .6, firstTurnWinRate: .6 };
    expect(biasWarnings(bias)).toMatch(/starting area looks stronger.*first-turn advantage/);
    expect(biasWarnings({ ...bias, enabled: false })).not.toContain('starting area');
    expect(biasWarnings({ ...bias, enabled: false })).toContain('first-turn advantage');
    expect(biasWarnings({ ...bias, delta: .099, firstTurnWinRate: .599 })).toBe('');
  });

  describe('side-advantage message', () => {
    const bias = { enabled: true, normalTeamAWinRate: 1, swappedTeamAWinRate: 0, delta: 1, firstTurnWinRate: .5 };
    const check = 'Check spawn edges, terrain and objectives near each area.';

    it('names Team A\u2019s area when Team A wins more from its own area', () => {
      expect(biasWarnings(bias)).toBe('Team A\u2019s starting area looks stronger. Team A won 100% from its own area and 0% from Team B\u2019s. ' + check);
    });

    it('names Team B\u2019s area when Team A wins more from Team B\u2019s area', () => {
      expect(biasWarnings({ ...bias, normalTeamAWinRate: 0, swappedTeamAWinRate: 1, delta: -1 }, 'random'))
        .toBe('Team B\u2019s starting area looks stronger. Team A won 0% from its own area and 100% from Team B\u2019s. ' + check);
    });

    it('stays quiet below the 10-point threshold and when swapping is off', () => {
      expect(biasWarnings({ ...bias, normalTeamAWinRate: .55, swappedTeamAWinRate: .46, delta: .09 })).toBe('');
      expect(biasWarnings({ ...bias, enabled: false })).toBe('');
    });

    it('says turn order could also be the cause when the first team is fixed', () => {
      for (const fixed of ['team_a', 'team_b'] as const) {
        expect(biasWarnings(bias, fixed)).toMatch(/looks stronger.*turn order.*could also be the cause.*Random first turn/i);
      }
      expect(biasWarnings(bias, 'random')).not.toMatch(/turn order/i);
    });
  });

  it('pairs sides and first turns, awards kill VP, reports Wilson bounds and handles wipeout off', async () => {
    const { rules, run } = fixture();
    rules.units.forEach(u => { u.hp = 1; });
    const { skirmish: s, callout } = await run({ autoSwapSides: true, killVp: 3, rounds: 4 });
    expect(s).toMatchObject({ teamAWins: 5, teamBWins: 5, draws: 0, avgRounds: 1, wipeoutRate: 1,
      sideBias: { normalTeamAWinRate: 1, swappedTeamAWinRate: 0, delta: 1, firstTurnWinRate: 1 } });
    expect(s.records[1]).toMatchObject({ firstTeam: 'B', winner: 'B', teamBKillVp: 3, teamBVp: 3, endedBy: 'wipeout' });
    expect(s.teamAWinRateCi95[0]).toBeCloseTo(.23659, 4);
    expect(s.teamBWinRateCi95[1]).toBeCloseTo(.76341, 4);
    expect(callout).toMatch(/95% CI.*Kills.*starting area/);
    const random = await run({ autoSwapSides: true, firstTurn: 'random' });
    random.skirmish.records.forEach((r, i, records) => {
      expect(r.swappedSides).toBe(i % 2 === 1);
      if (i % 2) expect(records[i - 1].firstTeam).not.toBe(r.firstTeam);
    });
    const off = await run({ wipeoutEndsMatch: false, rounds: 3, tieBreakers: ['draw'] });
    expect(off.skirmish.records[0]).toMatchObject({ winner: 'draw', roundsPlayed: 3, endedBy: 'rounds' });
    expect(off.skirmish.teamAWinRateCi95[0]).toBe(0);
  });

  it('applies the configured tie chain and caps actual damage at remaining HP', async () => {
    const { run, rules, setup } = fixture();
    rules.units[0].hp = 2;
    rules.units[1].rangeInches = 0;
    expect((await run()).skirmish.teamBWins).toBe(10);
    expect((await run({ tieBreakers: ['total_damage'] })).skirmish.teamAWins).toBe(10);
    expect((await run({ tieBreakers: ['draw', 'surviving_hp'] })).skirmish.draws).toBe(10);
    setup.roleBindings.damage = 'hit';
    rules.mechanics[0].modifiers.push({ type: 'flat_bonus', id: 'bonus', value: 15 });
    expect((await run()).skirmish.records[0]).toMatchObject({ teamADamage: 10, teamBSurviving: 0, winner: 'A' });
  });

  it('uses saves, damage checks, stat thresholds, triggered modifiers and failed morale', async () => {
    const { run, rules, setup } = fixture();
    const roles = setup.roleBindings;
    roles.defence = 'hit';
    expect((await run()).skirmish.records[0].teamADamage).toBe(0);
    roles.defence = null;
    roles.damage = 'fail';
    expect((await run()).skirmish.records[0].teamADamage).toBe(0);
    roles.damage = null;
    roles.morale = 'fail';
    rules.mechanics[0].target = { kind: 'lte_stat', statId: 'HP' };
    expect((await run()).skirmish.records[0]).toMatchObject({ teamADamage: 1, teamBDamage: 0 });
    rules.mechanics[0].modifiers = [{ id: 'range', type: 'flat_bonus', value: 20, trigger: { kind: 'range_gt', inches: 10 } }];
    expect((await run()).skirmish.records[0].teamADamage).toBe(0);
  });

  it('resolves an overwatch crossing before a later first touch even when the endpoint is outside range', async () => {
    const { setup, rules, run, board, marker } = fixture();
    board.markers[0].x = 22;
    setup.teams[0].aiPosture = 'objective_first';
    setup.roleBindings.reaction = 'hit';
    rules.units[0].moveInches = 24;
    rules.units[0].hp = 1;
    rules.units[1].rangeInches = 1;
    const { skirmish } = await run({ objectives: [{ ...marker, trigger: 'first_touch', rangeInches: .5 }] });
    expect(skirmish.records[0]).toMatchObject({ teamBDamage: 1, teamAObjectiveVp: 0, winner: 'B' });
    expect(skirmish.samples[0].frames[1].units[0]).toMatchObject({ x: 20, alive: false });
  });

  it('allows a dash, locks movement in melee and falls back to the ranged mechanic in a brawl', async () => {
    const { setup, rules, run, board, marker } = fixture();
    rules.units[0].moveInches = 2;
    rules.units[0].rangeInches = 0;
    expect((await run()).skirmish.samples[0].frames[1].units[0].x).toBe(7);
    board.markers.push(...[2, 2.75].map(x => ({ ...board.markers[0], type: 'deployment' as const, id: String(x), x })));
    board.markers[0].x = 12;
    setup.teams[0].aiPosture = 'objective_first';
    const locked = await run({ objectives: [marker] });
    expect(locked.skirmish.records[0].teamADamage).toBe(1);
    expect(locked.skirmish.samples[0].frames[1].units[0].x).toBe(3);
    const unlocked = await run({ objectives: [marker], meleeLocksMovement: false });
    expect(unlocked.skirmish.samples[0].frames[1].units[0].x).toBeGreaterThan(3);
  });

  it('limits overwatch to one shot per unit each round and permits melee-only combat', async () => {
    const { rules, setup, run } = fixture();
    rules.units[0].rangeInches = 0;
    rules.units[0].moveInches = 2;
    setup.teams[0].roster[0].count = 2;
    setup.roleBindings.reaction = 'hit';
    expect((await run({ rounds: 2 })).skirmish.records[0].teamBDamage).toBe(4);
    setup.roleBindings.reaction = null;
    setup.roleBindings.meleeAttack = 'hit';
    setup.roleBindings.rangedAttack = null;
    rules.units[0].moveInches = 30;
    expect((await run()).skirmish.records[0].teamADamage).toBe(2);
  });

  it.each(['balanced', 'aggressive', 'objective_first', 'defensive'] as const)('weights attacks and movement for %s', async posture => {
    const { run, setup, rules, marker, board } = fixture();
    setup.teams[0].aiPosture = posture;
    rules.units[0].moveInches = 6;
    board.markers[0].x = 10;
    const { skirmish } = await run({ actionBudget: 'one_action', objectives: [marker] });
    expect(skirmish.samples[0].frames[1].events[0].type).toBe(['aggressive', 'defensive'].includes(posture) ? 'hit' : 'move');
  });

  it('rejects invalid rules before providing progress', async () => {
    const { run, rules, setup, marker } = fixture();
    for (const patch of [{ rounds: 0 }, { roleBindings: autoBindRoles([]) },
      { roleBindings: { ...setup.roleBindings, damage: 'missing' } }, { objectives: [{ ...marker, markerId: 'missing' }] }]) {
      await expect(run(patch)).rejects.toBeInstanceOf(UnsupportedRuleError);
    }
    rules.mechanics[0].target = { kind: 'lte_stat', statId: 'Skill' };
    await expect(run()).rejects.toMatchObject({ code: 'unknown_stat' });
    setup.teams[1].roster = [];
    await expect(run()).rejects.toMatchObject({ code: 'invalid_setup' });
  });

  it('throws for a pre-abort, returns exact partial records on cancellation and yields to timers', async () => {
    const { setup, rules, board } = fixture();
    setup.matches = 100;
    await expect(runSkirmishSimulation(setup, rules, board, { signal: AbortSignal.abort('cancel') })).rejects.toMatchObject({ name: 'AbortError' });
    for (const count of [1, 10]) {
      const controller = new AbortController();
      const result = await runSkirmishSimulation(setup, rules, board, { signal: controller.signal, onProgress(done) {
        if (done !== 1) return;
        if (count === 1) controller.abort();
        else setTimeout(() => controller.abort(), 0);
      } });
      expect(result.partial).toEqual({ completed: count, total: 100 });
      expect(result.skirmish.matches).toBe(count);
      expect(validResult(saved(result))).toBe(true);
    }
  });
});
