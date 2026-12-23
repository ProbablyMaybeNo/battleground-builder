import { groundLayer, rects, type Board, type Rect } from '../../domain/model';
import { resolveSequence } from './dice';
import type { Mechanic, Point, ReplayEvent, ReplayFrame, ReplayUnit, UnitTemplate } from './types';

interface Unit extends ReplayUnit { profile: UnitTemplate }
const distance = (a: Point, b: Point) => Math.hypot(b.x - a.x, b.y - a.y);
const center = (r: Rect) => ({ x: r.x + r.w / 2, y: r.y + r.d / 2 });
export const obstacles = (board: Board) => board.structures.filter(s => !groundLayer(s)).flatMap(rects);

// Clip the entire segment against each solid footprint, including thin walls between endpoints.
export function clearPath(a: Point, b: Point, solids: Rect[]) {
  return !solids.some(r => {
    let enter = 0, exit = 1;
    for (const axis of ['x', 'y'] as const) {
      const delta = b[axis] - a[axis], lo = r[axis], hi = lo + (axis === 'x' ? r.w : r.d);
      if (!delta) {
        if (a[axis] < lo || a[axis] > hi) return false;
      } else {
        const near = (lo - a[axis]) / delta, far = (hi - a[axis]) / delta;
        enter = Math.max(enter, Math.min(near, far));
        exit = Math.min(exit, Math.max(near, far));
        if (exit < enter) return false;
      }
    }
    return true;
  });
}

export function spawnUnits(board: Board, templates: UnitTemplate[], solids = obstacles(board)) {
  const units: Unit[] = [];
  const zones = board.markers.filter(m => m.type === 'deployment');
  for (const team of ['A', 'B'] as const) {
    const roster = templates.filter(u => u.team === team);
    const count = roster.reduce((n, u) => n + u.count, 0);
    if (count > 100) throw Error('Use up to 100 test units per team.');
    const edge = { x: team === 'A' ? 0 : board.width - 1, y: 0, w: 1, d: board.depth };
    const zone = zones[team === 'A' ? 0 : 1] ?? edge;
    let number = 0;
    for (const profile of roster) for (let i = 0; i < profile.count; i++) {
      number++;
      const fraction = number / (count + 1);
      let point: Point | undefined;
      // Prefer an even line, then search the zone for free space around blocked spawn positions.
      for (let j = 0; j <= 100; j++) {
        const fx = j ? ((j - 1) % 10 + .5) / 10 : zone.w > zone.d ? fraction : .5;
        const fy = j ? (Math.floor((j - 1) / 10) + .5) / 10 : zone.w > zone.d ? .5 : fraction;
        const p = { x: zone.x + zone.w * fx, y: zone.y + zone.d * fy };
        if (clearPath(p, p, solids) && units.every(u => distance(u, p) > .001)) { point = p; break; }
      }
      if (!point) throw Error('Team ' + team + ' needs open space in its deployment zone.');
      units.push({ ...point, team, number, id: team + number, hp: profile.hp, alive: true, profile });
    }
  }
  return units;
}

export function battlefield(board: Board, templates: UnitTemplate[]) {
  const solids = obstacles(board);
  const objectives = board.markers.filter(m => m.type === 'objective').map(m => ({ ...center(m), id: m.id }));
  return { board, solids, objectives, spawn: spawnUnits(board, templates, solids) };
}
type Field = ReturnType<typeof battlefield>;

function nearest<T extends Point>(unit: Unit, points: T[]) {
  return points.reduce<T | undefined>((best, p) => !best || distance(unit, p) < distance(unit, best) ? p : best, undefined);
}

function advance(unit: Unit, goal: Point, { board, solids }: Field) {
  const length = Math.min(distance(unit, goal), unit.profile.moveInches);
  if (!length) return false;
  const angle = Math.atan2(goal.y - unit.y, goal.x - unit.x);
  for (const offset of [0, 1, -1, 2, -2]) {
    const direction = angle + offset * Math.PI / 4;
    const p = { x: unit.x + length * Math.cos(direction), y: unit.y + length * Math.sin(direction) };
    if (p.x < 0 || p.y < 0 || p.x > board.width || p.y > board.depth || !clearPath(unit, p, solids)) continue;
    Object.assign(unit, p);
    return true;
  }
  return false;
}

export function playRun(field: Field, steps: Mechanic[], random: () => number, passes: number[],
  record: (event: ReplayEvent) => void, sample: boolean) {
  const units = field.spawn.map(u => ({ ...u }));
  const frames: ReplayFrame[] = [];
  let events: ReplayEvent[] = [];
  let attempts = 0, hits = 0;
  function emit(type: ReplayEvent['type'], unit: Unit, at: Point, targetId?: string) {
    const event = { type, unitId: unit.id, x: at.x, y: at.y, targetId };
    record(event);
    if (sample) events.push(event);
  }
  function capture(turn: number) {
    if (sample) frames.push({ turn, events, units: units.map(({ profile: _, ...unit }) => unit) });
    events = [];
  }
  capture(0);
  for (let turn = 1; turn <= 6; turn++) {
    const order = units.filter(u => u.alive);
    if (!order.some(u => u.team === 'A') || !order.some(u => u.team === 'B')) break;
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    for (const u of order) {
      if (!u.alive) continue;
      const enemies = units.filter(v => v.alive && v.team !== u.team);
      const enemy = nearest(u, enemies);
      if (!enemy) break;
      const objective = nearest(u, field.objectives);
      const goal = objective && distance(u, objective) > .5 ? objective : enemy;
      if (advance(u, goal, field)) emit('move', u, u);
      if (objective && distance(u, objective) <= 1) emit('objective', u, u, objective.id);
      const { moveInches, rangeInches } = u.profile;
      const target = nearest(u, enemies.filter(v => distance(u, v) <= rangeInches && clearPath(u, v, field.solids)));
      if (!target) continue;
      attempts++;
      const stats = { hp: u.hp, move: moveInches, range: rangeInches, moveInches, rangeInches };
      if (resolveSequence(steps, { board: field.board, attacker: u, target, stats }, random, passes)) {
        hits++;
        emit('hit', u, target, target.id);
        if (--target.hp === 0) {
          target.alive = false;
          emit('kill', u, target, target.id);
        }
      }
    }
    capture(turn);
  }
  const remaining = (team: Unit['team']) => units.reduce((sum, u) => sum + (u.team === team ? u.hp : 0), 0);
  return { attempts, hits, frames, won: remaining('A') > remaining('B') };
}
