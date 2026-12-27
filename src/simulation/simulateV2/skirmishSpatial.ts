import { groundLayer, rects, type Board, type Rect } from '../../domain/model';
import { clearPath, spawnUnits } from './spatial';
import { defaultTerrainTags, UnsupportedRuleError, type TeamSetup } from './skirmishTypes';
import type { Point, UnitTemplate } from './types';

export const distance = (a: Point, b: Point) => Math.hypot(b.x - a.x, b.y - a.y);
export const between = (a: Point, b: Point, t: number) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
const normalize = (s: string) => s.trim().toLowerCase().replace(/[ -]/g, '_');

export function terrainFor(board: Board, tags = defaultTerrainTags(), clearance = .25) {
  const blocking: Rect[] = [], cover: Rect[] = [], difficult: Rect[] = [];
  for (const s of board.structures) {
    const labels = [s.type, s.name, s.symbol, s.rules?.cardId, s.rules?.parameters?.tag, ...s.rulesLinks ?? []];
    const matches = (list: string[]) => list.some(tag => labels.some(v => typeof v === 'string' && normalize(v) === normalize(tag)));
    const low = matches(tags.coverTags), slow = matches(tags.difficultTags);
    if (low) cover.push(...rects(s));
    if (slow) difficult.push(...rects(s));
    if (matches(tags.blockingTags) || (!low && !slow && !groundLayer(s))) blocking.push(...rects(s));
  }
  const solids = blocking.map(r => ({
    x: r.x - clearance, y: r.y - clearance, w: r.w + 2 * clearance, d: r.d + 2 * clearance,
  }));
  const corners = [...solids, ...difficult].flatMap(r =>
    [r.x - .001, r.x + r.w + .001].flatMap(x => [r.y - .001, r.y + r.d + .001].map(y => ({ x, y }))))
    .filter(p => p.x >= clearance && p.y >= clearance && p.x <= board.width - clearance
      && p.y <= board.depth - clearance && clearPath(p, p, solids));
  return { width: board.width, depth: board.depth, blocking, cover, difficult, solids, corners, edges: new Map<number, number>() };
}
export type Terrain = ReturnType<typeof terrainFor>;

export function lineOfSight(a: Point, b: Point, terrain: Terrain) {
  const length = distance(a, b);
  let visible = 0, covered = false;
  for (const offset of [0, -.35, .35]) {
    const dx = (b.y - a.y) * offset / (length || 1), dy = (a.x - b.x) * offset / (length || 1);
    const start = { x: a.x + dx, y: a.y + dy }, end = { x: b.x + dx, y: b.y + dy };
    if (clearPath(start, end, terrain.blocking)) {
      visible++;
      if (!clearPath(start, end, terrain.cover)) covered = true;
    }
  }
  return { hasLos: visible > 0, inCover: visible > 0 && (covered || visible < 3), distance: length };
}

// Clip each difficult footprint to the segment and merge overlaps before charging double.
function travel(a: Point, b: Point, terrain: Terrain, budget = Infinity) {
  const length = distance(a, b);
  const spans: [number, number][] = [];
  for (const r of terrain.difficult) {
    let start = 0, end = 1;
    for (const axis of ['x', 'y'] as const) {
      const delta = b[axis] - a[axis], lo = r[axis], hi = lo + (axis === 'x' ? r.w : r.d);
      if (delta === 0) {
        if (a[axis] < lo || a[axis] > hi) end = 0;
      } else {
        const t1 = (lo - a[axis]) / delta, t2 = (hi - a[axis]) / delta;
        start = Math.max(start, Math.min(t1, t2));
        end = Math.min(end, Math.max(t1, t2));
      }
    }
    if (end > start) spans.push([start * length, end * length]);
  }
  let cost = 0, pos = 0;
  spans.sort((x, y) => x[0] - y[0]);
  for (const [start, end] of spans) {
    if (end <= pos) continue;
    const normal = Math.max(0, start - pos);
    if (cost + normal >= budget) break;
    cost += normal;
    pos += normal;
    if (cost + 2 * (end - pos) >= budget) return { cost: budget, point: between(a, b, (pos + (budget - cost) / 2) / length) };
    cost += 2 * (end - pos);
    pos = end;
  }
  const step = Math.min(length - pos, budget - cost);
  return { cost: cost + step, point: between(a, b, length ? (pos + step) / length : 0) };
}

// A* on a visibility graph. Cache only the static corner-to-corner edges across matches.
export function findPath(start: Point, goal: Point, terrain: Terrain): Point[] {
  const { corners, solids, edges } = terrain;
  if (!clearPath(goal, goal, solids)) return [];
  if (clearPath(start, goal, solids) && clearPath(start, goal, terrain.difficult)) return [start, goal];
  const points = [...corners, start, goal], from = corners.length, to = from + 1;
  const open = new Set([from]), previous: number[] = [];
  const cost = points.map(() => Infinity), estimate = points.map(p => distance(p, goal));
  cost[from] = 0;
  while (open.size) {
    let i = -1;
    for (const k of open) if (i === -1 || cost[k] + estimate[k] < cost[i] + estimate[i]) i = k;
    if (i === to) {
      const route = [goal];
      while (i !== from) { i = previous[i]; route.push(points[i]); }
      return route.reverse();
    }
    open.delete(i);
    for (let j = 0; j <= to; j++) {
      if (cost[j] <= cost[i]) continue;
      const key = Math.min(i, j) * from + Math.max(i, j);
      const cache = i < from && j < from;
      let weight = cache ? edges.get(key) : undefined;
      if (weight === undefined) {
        weight = clearPath(points[i], points[j], solids) ? travel(points[i], points[j], terrain).cost : Infinity;
        if (cache) edges.set(key, weight);
      }
      if (cost[i] + weight < cost[j]) {
        cost[j] = cost[i] + weight;
        previous[j] = i;
        open.add(j);
      }
    }
  }
  return [];
}

export function moveAlongPath(start: Point, goal: Point, terrain: Terrain, budget: number, radius = 0) {
  let path = findPath(start, goal, terrain);
  // A marker can sit inside a building. Try walkable points within its scoring radius.
  if (!path.length && radius > 0) {
    const ring = Array.from({ length: 16 }, (_, i) => ({
      x: goal.x + .999 * radius * Math.cos(i * Math.PI / 8), y: goal.y + .999 * radius * Math.sin(i * Math.PI / 8),
    })).filter(p => p.x >= 0 && p.y >= 0 && p.x <= terrain.width && p.y <= terrain.depth && clearPath(p, p, terrain.solids));
    for (const p of ring.sort((a, b) => distance(a, start) - distance(b, start))) {
      path = findPath(start, p, terrain);
      if (path.length) break;
    }
  }
  const steps: Point[] = [];
  for (let i = 1; budget > 0 && i < path.length; i++) {
    const { point, cost } = travel(path[i - 1], path[i], terrain, budget);
    if (cost > 0) steps.push(point);
    budget -= cost;
  }
  return steps;
}

function edgeZone(board: Board, side: TeamSetup): Rect {
  const { width, depth } = board;
  const edge = side.spawnEdge === 'auto' ? side.team === 'A' ? 'west' : 'east' : side.spawnEdge;
  const size = side.spawnDepthInches;
  if (edge === 'north' || edge === 'south') {
    const d = Math.min(size, depth / 2);
    return { x: 0, y: edge === 'north' ? 0 : depth - d, w: width, d };
  }
  const w = Math.min(size, width / 2);
  return { x: edge === 'west' ? 0 : width - w, y: 0, w, d: depth };
}

export function deployUnits(board: Board, teams: TeamSetup[], templates: UnitTemplate[], swappedSides: boolean, terrain = terrainFor(board)) {
  const zones = board.markers.filter(m => m.type === 'deployment');
  const sides = [teams.find(t => t.team === 'A')!, teams.find(t => t.team === 'B')!];
  const markers = sides.map((team, i) => zones[i] ?? {
    ...edgeZone(board, team), id: team.team, type: 'deployment' as const, name: team.name, color: '', notes: '',
  });
  const roster = teams.flatMap(team => team.roster.map(({ unitTemplateId, count }) => {
    const profile = templates.find(u => u.id === unitTemplateId);
    if (!profile) throw new UnsupportedRuleError('missing_unit', 'Unknown unit template ' + unitTemplateId);
    return { ...profile, team: team.team, count };
  }));
  try {
    return spawnUnits({ ...board, markers: swappedSides ? markers.reverse() : markers }, roster, terrain.solids);
  } catch (error) {
    throw new UnsupportedRuleError('deployment', (error as Error).message);
  }
}

// Parameter interval on a movement leg inside a circular trigger radius.
export function withinRange(start: Point, end: Point, center: Point, radius: number) {
  const dx = end.x - start.x, dy = end.y - start.y, lengthSquared = dx * dx + dy * dy;
  if (!lengthSquared) return distance(start, center) <= radius ? [0, 1] : null;
  const t = ((center.x - start.x) * dx + (center.y - start.y) * dy) / lengthSquared;
  const h = distance(center, between(start, end, t));
  if (h > radius) return null;
  const half = Math.sqrt((radius * radius - h * h) / lengthSquared);
  const enter = Math.max(0, t - half), exit = Math.min(1, t + half);
  return enter <= exit ? [enter, exit] : null;
}
