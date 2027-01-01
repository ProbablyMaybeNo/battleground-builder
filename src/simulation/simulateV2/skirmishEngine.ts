import type { Board } from '../../domain/model';
import { resolveDice } from './dice';
import { grids } from './engine';
import { keyedRng } from './keyedRng';
import { legalActions, type Action, type Fighter, type TargetMarker } from './skirmishAi';
import { between, deployUnits, distance, lineOfSight, terrainFor, withinRange } from './skirmishSpatial';
import { UnsupportedRuleError, type SkirmishMatchRecord, type SkirmishSetup, type SkirmishSummary, type Team } from './skirmishTypes';
import type { Point, ReplayEvent, ReplayFrame, Ruleset, SkirmishResult } from './types';
import { validMechanic, validSkirmishSetup, validUnit } from './validate';

export { autoBindRoles, createSkirmishSetup, starterWinConditions } from './winConditions';
export { UnsupportedRuleError } from './skirmishTypes';

const tally = () => ({ A: 0, B: 0 });
const stats = ({ hp, profile: { moveInches, rangeInches } }: Fighter) => ({
  hp, move: moveInches, range: rangeInches, moveinches: moveInches, rangeinches: rangeInches,
});

function prepare(setup: SkirmishSetup, ruleset: Ruleset, board: Board) {
  if (!validSkirmishSetup(setup) || setup.rulesetId !== ruleset.id)
    throw new UnsupportedRuleError('invalid_setup', 'Check rounds, teams, rosters and battle rules.');
  if (!setup.roleBindings.rangedAttack && !setup.roleBindings.meleeAttack)
    throw new UnsupportedRuleError('missing_attack', 'Bind a ranged or melee attack mechanic.');
  if (![board.width, board.depth].every(n => Number.isSafeInteger(n) && n > 0 && n <= 120))
    throw new UnsupportedRuleError('invalid_board');
  const ids = new Set([...Object.values(setup.roleBindings), ...setup.objectives.map(o => o.interactMechanicId)]);
  const mechanics = new Map(ruleset.mechanics.filter(m => ids.has(m.id)).map(m => [m.id, m]));
  for (const id of ids) {
    if (!id) continue;
    const m = mechanics.get(id);
    if (!m || !validMechanic(m)) throw new UnsupportedRuleError('invalid_mechanic', 'Check mechanic ' + id);
    if (m.modifiers.some(mod => (mod.type === 'extra_dice' && mod.count > 1000) || (mod.type === 'reroll' && mod.maxRerolls > 1000)))
      throw new UnsupportedRuleError('modifier_limit', 'Use at most 1,000 extra dice or rerolls per modifier.');
  }
  const markers = setup.objectives.map(o => {
    const m = board.markers.find(m => m.id === o.markerId && m.type === o.kind);
    if (!m) throw new UnsupportedRuleError('missing_marker', 'Check board marker ' + o.label);
    return { ...o, x: m.x + m.w / 2, y: m.y + m.d / 2 };
  });
  const terrain = terrainFor(board, setup.terrainTags);
  const deploy = (swap: boolean) => deployUnits(board, setup.teams, ruleset.units, swap, terrain);
  const normal = deploy(false), swapped = setup.autoSwapSides ? deploy(true) : normal;
  if (normal.some(u => !validUnit(u.profile))) throw new UnsupportedRuleError('invalid_unit');
  for (const { target } of mechanics.values()) {
    if (target?.kind !== 'lte_stat') continue;
    const id = target.statId;
    if (!Object.hasOwn(stats(normal[0]), id.toLowerCase()) && !Number.isFinite(Number(id)))
      throw new UnsupportedRuleError('unknown_stat', 'Unknown stat “' + id + '”. Use HP, move, range or a number.');
  }
  return { setup, board, mechanics, markers, terrain, normal, swapped, heat: grids(board), contested: new Map<string, number>() };
}
type Field = ReturnType<typeof prepare>;

function activationOrder(units: Fighter[], first: Team, setup: SkirmishSetup, index: number, round: number) {
  const alive = units.filter(u => u.alive);
  const left = alive.filter(u => u.team === first), right = alive.filter(u => u.team !== first);
  if (setup.activation === 'igougo') return [...left, ...right];
  if (setup.activation === 'initiative') {
    // Draw independent priorities once or each round. Reserve the opening activation for the first team.
    const phase = setup.rerollInitiativeEachRound ? round : 1;
    const ranked = alive.map(u => ({ u, priority: keyedRng(setup.seed, index, 'initiative', phase, u.id)() }))
      .sort((a, b) => b.priority - a.priority).map(entry => entry.u);
    const leader = ranked.findIndex(u => u.team === first);
    if (leader > 0) ranked.unshift(...ranked.splice(leader, 1));
    return ranked;
  }
  const order: Fighter[] = [];
  // Spend passes between activations to keep the smaller side in play until the last pair.
  const slots = Math.max(left.length, right.length);
  for (let i = 0; i < slots; i++) {
    for (const team of [left, right]) {
      if (setup.unevenActivations === 'finish_remaining') {
        if (team[i]) order.push(team[i]);
      } else {
        const k = Math.floor(i * team.length / slots);
        if (!i || k !== Math.floor((i - 1) * team.length / slots)) order.push(team[k]);
      }
    }
  }
  return order;
}

function play(field: Field, index: number, sample: boolean) {
  const { setup, board, mechanics, markers, terrain, contested } = field;
  const roles = setup.roleBindings;
  const swappedSides = setup.autoSwapSides && index % 2 === 1;
  const pair = setup.autoSwapSides ? Math.floor(index / 2) : index;
  const opening = (round: number): Team => {
    const base = (round > 1 || setup.firstTurn === 'random') ? keyedRng(setup.seed, pair, 'first', round)() < .5
      : setup.firstTurn === 'team_a';
    return base !== swappedSides ? 'A' : 'B';
  };
  const firstTeam = opening(1);
  const units = (swappedSides ? field.swapped : field.normal).map(u => ({ ...u }));
  const markerVp = Object.fromEntries(markers.map(m => [m.markerId, tally()]));
  const objective = tally(), kills = tally(), damage = tally(), surviving = tally(), hp = tally();
  const spent = new Set<string>(), shaken = new Set<string>(), reacted = new Set<string>();
  const frames: ReplayFrame[] = [];
  let events: ReplayEvent[] = [];
  let round = 0, wiped = false;
  function emit(type: ReplayEvent['type'], unit: Fighter, p: Point, targetId?: string) {
    const event = { type, unitId: unit.id, x: p.x, y: p.y, targetId };
    field.heat.record(event);
    if (sample) events.push(event);
  }
  function capture() {
    if (sample) frames.push({ turn: round, events, units: units.map(({ profile: _, ...u }) => u) });
    events = [];
  }
  function roll(id: string, actor: Fighter, target: Point, ...keys: (number | string)[]) {
    return resolveDice(mechanics.get(id)!, { board, attacker: actor, target, stats: stats(actor) },
      keyedRng(setup.seed, index, round, actor.id, ...keys));
  }
  function attack(actor: Fighter, target: Fighter, id: string, event: string) {
    if (!roll(id, actor, target, event, target.id, 'hit').passed) return;
    emit('hit', actor, target, target.id);
    if (roles.defence && roll(roles.defence, target, actor, event, actor.id, 'save').passed) return;
    const wound = roles.damage && roll(roles.damage, actor, target, event, target.id, 'damage');
    const amount = wound ? wound.passed ? Math.max(0, Math.floor(wound.value)) : 0 : 1;
    if (!amount) return;
    damage[actor.team] += Math.min(target.hp, amount);
    target.hp = Math.max(0, target.hp - amount);
    if (!target.hp) {
      target.alive = false;
      kills[actor.team] += setup.killVp;
      emit('kill', actor, target, target.id);
      wiped = setup.wipeoutEndsMatch && !units.some(u => u.team === target.team && u.alive);
    } else if (roles.morale && !roll(roles.morale, target, actor, event, actor.id, 'morale').passed) shaken.add(target.id);
  }
  function active(m: TargetMarker) { return m.vp > 0 && !spent.has(m.markerId); }
  function award(m: TargetMarker, u: Fighter) {
    spent.add(m.markerId);
    markerVp[m.markerId][u.team] += m.vp;
    objective[u.team] += m.vp;
    emit('objective', u, m, m.markerId);
  }
  function touch(u: Fighter) {
    for (const m of markers) if (active(m) && m.trigger === 'first_touch' && distance(u, m) <= m.rangeInches) award(m, u);
  }
  function move(u: Fighter, end: Point) {
    const start = { x: u.x, y: u.y };
    // Resolve crossings in travel order, so a lethal reaction stops the move before later objectives.
    const crossings: { t: number; resolve: () => void }[] = [];
    for (const m of markers) {
      if (!active(m) || m.trigger !== 'first_touch') continue;
      const span = withinRange(start, end, m, m.rangeInches);
      if (span) crossings.push({ t: span[0], resolve: () => award(m, u) });
    }
    const reaction = roles.reaction;
    if (reaction) for (const enemy of units) {
      if (!enemy.alive || enemy.team === u.team || reacted.has(enemy.id)) continue;
      const span = withinRange(start, end, enemy, enemy.profile.rangeInches);
      if (!span) continue;
      const [enter, exit] = span;
      // Test both endpoints and sample occlusion every quarter inch inside the range circle.
      const n = Math.max(1, Math.ceil((exit - enter) * distance(start, end) * 4));
      for (let i = 0; i <= n; i++) {
        const t = enter + (exit - enter) * i / n;
        if (!lineOfSight(enemy, between(start, end, t), terrain).hasLos) continue;
        crossings.push({ t, resolve() {
          reacted.add(enemy.id);
          attack(enemy, u, reaction, 'reaction');
        } });
        break;
      }
    }
    for (const crossing of crossings.sort((a, b) => a.t - b.t)) {
      Object.assign(u, between(start, end, crossing.t));
      crossing.resolve();
      if (!u.alive) break;
    }
    if (u.alive) { u.x = end.x; u.y = end.y; }
    emit('move', u, u);
  }
  function activate(u: Fighter) {
    const used: Action['kind'][] = [];
    while (u.alive && !wiped) {
      const action = legalActions(u, units, markers.filter(active), terrain, setup, used)[0];
      if (!action || action.kind === 'hold') break;
      used.push(action.kind);
      if (shaken.delete(u.id)) continue;
      switch (action.kind) {
        case 'move': case 'dash':
          for (const p of action.steps) if (u.alive) move(u, p);
          break;
        case 'interact': {
          const m = action.marker;
          const id = m.interactMechanicId === undefined ? roles.interact : m.interactMechanicId;
          if (!id || roll(id, u, m, 'interact', m.markerId, used.length).passed) award(m, u);
          break;
        }
        case 'melee_attack': case 'ranged_attack': {
          const id = action.kind === 'melee_attack' ? roles.meleeAttack ?? roles.rangedAttack : roles.rangedAttack;
          attack(u, action.target, id!, action.kind + used.filter(k => k === action.kind).length);
          break;
        }
      }
    }
  }
  capture();
  while (round < setup.rounds && !wiped) {
    round++;
    reacted.clear();
    for (const m of markers) if (m.timing === 'each_round') spent.delete(m.markerId);
    const first = setup.activation === 'initiative' && setup.rerollInitiativeEachRound ? opening(round) : firstTeam;
    const order = activationOrder(units, first, setup, index, round);
    for (const u of order) touch(u);
    for (const u of order) {
      if (wiped) break;
      if (u.alive) activate(u);
    }
    for (const m of markers) {
      if (!m.vp) continue;
      const nearby = units.filter(u => u.alive && distance(m, u) <= m.rangeInches);
      const a = nearby.filter(u => u.team === 'A'), b = nearby.filter(u => u.team === 'B');
      if (a.length && b.length) contested.set(m.markerId, (contested.get(m.markerId) ?? 0) + 1);
      if (!active(m) || a.length === b.length) continue;
      if (m.trigger === 'outnumber' || (m.trigger === 'hold_uncontested' && (!a.length || !b.length)))
        award(m, a.length > b.length ? a[0] : b[0]);
    }
    capture();
  }
  for (const u of units) if (u.alive) { surviving[u.team]++; hp[u.team] += u.hp; }
  const teamAVp = objective.A + kills.A, teamBVp = objective.B + kills.B;
  let margin = wiped ? surviving.A - surviving.B : teamAVp - teamBVp;
  for (const tie of setup.tieBreakers) {
    if (margin || tie === 'draw') break;
    const counts = { surviving_units: surviving, surviving_hp: hp, total_damage: damage }[tie];
    margin = counts.A - counts.B;
  }
  const record: SkirmishMatchRecord = {
    matchIndex: index, swappedSides, firstTeam, winner: margin > 0 ? 'A' : margin < 0 ? 'B' : 'draw',
    endedBy: wiped ? 'wipeout' : 'rounds', roundsPlayed: round, teamAVp, teamBVp, markerVp,
    teamAObjectiveVp: objective.A, teamBObjectiveVp: objective.B, teamAKillVp: kills.A, teamBKillVp: kills.B,
    teamASurviving: surviving.A, teamBSurviving: surviving.B, teamADamage: damage.A, teamBDamage: damage.B,
  };
  return { record, frames };
}

export function wilson(wins: number, n: number): [number, number] {
  const z = 1.959963984540054, p = wins / n;
  const center = wins + z * z / 2, radius = z * Math.sqrt(n * p * (1 - p) + z * z / 4);
  return [wins ? (center - radius) / (n + z * z) : 0, wins === n ? 1 : (center + radius) / (n + z * z)];
}

function summarize(field: Field, records: SkirmishMatchRecord[], samples: SkirmishSummary['samples']): SkirmishSummary {
  const matches = records.length;
  const avg = (f: (r: SkirmishMatchRecord) => number) => records.reduce((sum, r) => sum + f(r), 0) / matches;
  const teamAWins = records.filter(r => r.winner === 'A').length;
  const teamBWins = records.filter(r => r.winner === 'B').length;
  const draws = matches - teamAWins - teamBWins;
  const sideRate = (swap: boolean) => {
    const side = records.filter(r => r.swappedSides === swap);
    return side.filter(r => r.winner === 'A').length / (side.length || 1);
  };
  const normalTeamAWinRate = sideRate(false), swappedTeamAWinRate = sideRate(true);
  return {
    matches, teamAWins, teamBWins, draws, teamAWinRate: teamAWins / matches, teamBWinRate: teamBWins / matches, drawRate: draws / matches,
    teamAWinRateCi95: wilson(teamAWins, matches), teamBWinRateCi95: wilson(teamBWins, matches),
    sideBias: { enabled: field.setup.autoSwapSides, normalTeamAWinRate, swappedTeamAWinRate,
      delta: field.setup.autoSwapSides && matches > 1 ? normalTeamAWinRate - swappedTeamAWinRate : 0,
      firstTurnWinRate: avg(r => Number(r.winner === r.firstTeam)) },
    avgTeamAVp: avg(r => r.teamAVp), avgTeamBVp: avg(r => r.teamBVp),
    avgTeamAObjectiveVp: avg(r => r.teamAObjectiveVp), avgTeamBObjectiveVp: avg(r => r.teamBObjectiveVp),
    avgTeamAKillVp: avg(r => r.teamAKillVp), avgTeamBKillVp: avg(r => r.teamBKillVp),
    avgRounds: avg(r => r.roundsPlayed), wipeoutRate: avg(r => Number(r.endedBy === 'wipeout')),
    perMarker: field.markers.map(({ markerId, label, kind }) => ({ markerId, label, kind,
      avgTeamAVp: avg(r => r.markerVp[markerId].A), avgTeamBVp: avg(r => r.markerVp[markerId].B),
      contestedRounds: field.contested.get(markerId) ?? 0 })),
    records, heatmap: field.heat.finish(), samples,
  };
}

export function biasWarnings({ enabled, delta, firstTurnWinRate, normalTeamAWinRate, swappedTeamAWinRate }: SkirmishSummary['sideBias'],
  firstTurn: SkirmishSetup['firstTurn'] = 'random') {
  const warnings = [];
  const pct = (v: number) => Number((100 * v).toFixed(1)) + '%';
  // A difference such as 0.6 - 0.5 can fall just below the threshold in floating point.
  if (enabled && Math.abs(delta) + Number.EPSILON >= .1) {
    // Normal: each team deploys in its own zone. Swapped: Team A deploys in Team B's zone and the reverse.
    // A positive delta means Team A did better from its own area, so Team A's area looks stronger.
    warnings.push('Team ' + (delta > 0 ? 'A' : 'B') + '\u2019s starting area looks stronger. Team A won ' + pct(normalTeamAWinRate) +
      ' from its own area and ' + pct(swappedTeamAWinRate) + ' from Team B\u2019s. Check spawn edges, terrain and objectives near each area.' +
      // The swap also flips who goes first, so a fixed first team confounds position with turn order.
      (firstTurn === 'random' ? '' : ' Turn order changes with the swap, so it could also be the cause. Try Random first turn.'));
  }
  if (firstTurnWinRate >= .6) warnings.push('Possible first-turn advantage. The starting team won ' +
    Number((100 * firstTurnWinRate).toFixed(1)) + '% of matches.');
  return warnings.join(' ');
}

export function skirmishCallout(s: SkirmishSummary, firstTurn?: SkirmishSetup['firstTurn']) {
  const pct = (v: number) => (100 * v).toFixed(1) + '%';
  const gap = s.teamAWinRate - s.teamBWinRate;
  const lead = gap === 0 ? 'The teams won equally often.' :
    'Team ' + (gap > 0 ? 'A' : 'B') + ' led by ' + (100 * Math.abs(gap)).toFixed(1) + ' percentage points.';
  const [aLow, aHigh] = s.teamAWinRateCi95, [bLow, bHigh] = s.teamBWinRateCi95;
  const overlap = aLow <= bHigh && bLow <= aHigh;
  const objective = s.avgTeamAObjectiveVp + s.avgTeamBObjectiveVp, kill = s.avgTeamAKillVp + s.avgTeamBKillVp;
  const driver = !objective && !kill ? 'Neither team scored VP.' : objective === kill ? 'Kills and objectives contributed equal VP.'
    : (objective > kill ? 'Objectives' : 'Kills') + ' accounted for ' + pct(Math.max(objective, kill) / (objective + kill)) + ' of VP.';
  return [lead, overlap ? 'The 95% CIs overlap.' : 'The 95% CIs do not overlap.',
    'Wipeouts ended ' + pct(s.wipeoutRate) + ' of matches.', driver, biasWarnings(s.sideBias, firstTurn)].filter(Boolean).join(' ');
}

interface Options { signal?: AbortSignal; keepPartial?: boolean; onProgress?: (done: number, total: number) => void }

export function runSkirmish({ board, setup, ruleset, ...options }: Options & {
  board: Board; setup: SkirmishSetup; ruleset: Ruleset;
}) {
  return runSkirmishSimulation(setup, ruleset, board, options);
}

export async function runSkirmishSimulation(setup: SkirmishSetup, ruleset: Ruleset, board: Board,
  { signal, onProgress, keepPartial = true }: Options = {}): Promise<SkirmishResult> {
  const abort = () => new DOMException('Skirmish cancelled', 'AbortError');
  if (signal?.aborted) throw abort();
  const field = prepare(structuredClone(setup), structuredClone(ruleset), structuredClone(board));
  const total = setup.matches;
  const records: SkirmishMatchRecord[] = [], samples: SkirmishSummary['samples'] = [];
  onProgress?.(0, total);
  for (let index = 0; index < total && !signal?.aborted; index++) {
    const { record, frames } = play(field, index, index < 5);
    records.push(record);
    if (frames.length) samples.push({ index, winner: record.winner, swappedSides: record.swappedSides, turns: frames.length - 1, frames });
    onProgress?.(records.length, total);
    if (records.length % 10 === 0 && records.length < total && !signal?.aborted) await new Promise(resolve => setTimeout(resolve, 0));
  }
  if (!records.length || (!keepPartial && signal?.aborted)) throw abort();
  const skirmish = summarize(field, records, samples);
  const { name, width, depth } = field.board;
  return { setup: field.setup, seed: field.setup.seed, board: { name, width, depth }, mechanics: [...field.mechanics.values()],
    variants: [], skirmish, callout: skirmishCallout(skirmish, field.setup.firstTurn), ...(records.length < total && { partial: { completed: records.length, total } }) };
}
