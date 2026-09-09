import type { Rect, Structure } from '../domain/model';

export type BaseShape = 'circle' | 'rectangle';
export interface FootprintSpec { shape?: BaseShape; width: number; depth?: number; facing?: number }
export interface Point { x: number; y: number }
const EPSILON = 0.00001;

/** Facing is measured clockwise from board +Y towards board +X. */
export function footprintPolygon(spec: FootprintSpec, segments = 64): Point[] {
  const facing = ((spec.facing ?? 0) * Math.PI) / 180;
  if (spec.shape !== 'rectangle') {
    const radius = spec.width / 2;
    return Array.from({ length: segments }, (_, index) => { const angle = (index / segments) * Math.PI * 2; return { x: Math.cos(angle) * radius, y: Math.sin(angle) * radius }; });
  }
  const width = spec.width, depth = spec.depth ?? width;
  const forward = { x: Math.sin(facing), y: Math.cos(facing) }, right = { x: Math.cos(facing), y: -Math.sin(facing) };
  const halfWidth = width / 2, halfDepth = depth / 2;
  return [{ x: right.x * halfWidth + forward.x * halfDepth, y: right.y * halfWidth + forward.y * halfDepth }, { x: -right.x * halfWidth + forward.x * halfDepth, y: -right.y * halfWidth + forward.y * halfDepth }, { x: -right.x * halfWidth - forward.x * halfDepth, y: -right.y * halfWidth - forward.y * halfDepth }, { x: right.x * halfWidth - forward.x * halfDepth, y: right.y * halfWidth - forward.y * halfDepth }];
}
export function translatePolygon(polygon: Point[], x: number, y: number): Point[] { return polygon.map(point => ({ x: point.x + x, y: point.y + y })); }
export function footprintBounds(spec: FootprintSpec): { minX: number; maxX: number; minY: number; maxY: number } {
  if (spec.shape !== 'rectangle') { const radius = spec.width / 2; return { minX: -radius, maxX: radius, minY: -radius, maxY: radius }; }
  const polygon = footprintPolygon(spec); return { minX: Math.min(...polygon.map(point => point.x)), maxX: Math.max(...polygon.map(point => point.x)), minY: Math.min(...polygon.map(point => point.y)), maxY: Math.max(...polygon.map(point => point.y)) };
}
function cross(a: Point, b: Point, c: Point): number { return (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x); }
function axes(polygon: Point[]): Point[] { return polygon.map((point, index) => { const next = polygon[(index + 1) % polygon.length]; return { x: -(next.y - point.y), y: next.x - point.x }; }); }
function projection(polygon: Point[], axis: Point): { min: number; max: number } { const values = polygon.map(point => point.x * axis.x + point.y * axis.y); return { min: Math.min(...values), max: Math.max(...values) }; }
/** Polygon overlap with edge touching allowed as a non-collision. */
export function polygonsOverlap(a: Point[], b: Point[]): boolean { for (const axis of [...axes(a), ...axes(b)]) { const pa = projection(a, axis), pb = projection(b, axis); if (pa.max <= pb.min + EPSILON || pb.max <= pa.min + EPSILON) return false; } return true; }
function rectPolygon(rectangle: Rect): Point[] { return [{ x: rectangle.x, y: rectangle.y }, { x: rectangle.x + rectangle.w, y: rectangle.y }, { x: rectangle.x + rectangle.w, y: rectangle.y + rectangle.d }, { x: rectangle.x, y: rectangle.y + rectangle.d }]; }
function circleRectOverlap(cx: number, cy: number, radius: number, rectangle: Rect): boolean { const nearestX = Math.max(rectangle.x, Math.min(cx, rectangle.x + rectangle.w)), nearestY = Math.max(rectangle.y, Math.min(cy, rectangle.y + rectangle.d)); return Math.hypot(cx - nearestX, cy - nearestY) < radius - EPSILON; }

function circleOrientedRectangleOverlap(radius: number, cx: number, cy: number, rectangle: FootprintSpec, rx: number, ry: number): boolean {
  const theta = ((rectangle.facing ?? 0) * Math.PI) / 180, forward = { x: Math.sin(theta), y: Math.cos(theta) }, right = { x: Math.cos(theta), y: -Math.sin(theta) };
  const dx = cx - rx, dy = cy - ry, localX = dx * right.x + dy * right.y, localY = dx * forward.x + dy * forward.y;
  const halfWidth = rectangle.width / 2, halfDepth = (rectangle.depth ?? rectangle.width) / 2, nearestX = Math.max(-halfWidth, Math.min(localX, halfWidth)), nearestY = Math.max(-halfDepth, Math.min(localY, halfDepth));
  return Math.hypot(localX - nearestX, localY - nearestY) < radius - EPSILON;
}
export function footprintOverlaps(spec: FootprintSpec, x: number, y: number, other: FootprintSpec, ox: number, oy: number): boolean {
  if (spec.shape !== 'rectangle' && other.shape !== 'rectangle') return Math.hypot(x - ox, y - oy) < (spec.width + other.width) / 2 - EPSILON;
  if (spec.shape !== 'rectangle') return circleOrientedRectangleOverlap(spec.width / 2, x, y, other, ox, oy);
  if (other.shape !== 'rectangle') return circleOrientedRectangleOverlap(other.width / 2, ox, oy, spec, x, y);
  return polygonsOverlap(translatePolygon(footprintPolygon(spec), x, y), translatePolygon(footprintPolygon(other), ox, oy));
}
/** Test a base against a structure's possibly joined axis-aligned rectangles. */
export function footprintOverlapsStructure(spec: FootprintSpec, x: number, y: number, structure: Structure): boolean { return structure.parts.some(part => { const rectangle = { x: structure.x + part.x, y: structure.y + part.y, w: part.w, d: part.d }; return spec.shape === 'rectangle' ? polygonsOverlap(translatePolygon(footprintPolygon(spec), x, y), rectPolygon(rectangle)) : circleRectOverlap(x, y, spec.width / 2, rectangle); }); }
/** Check coverage by the exact union of axis-aligned platform rectangles. */
export function footprintCoveredByRects(spec: FootprintSpec, x: number, y: number, rectangles: Rect[]): boolean {
  if (rectangles.length === 0) return false;
  const base = spec.shape === 'rectangle' ? translatePolygon(footprintPolygon(spec), x, y) : undefined, bounds = footprintBounds(spec);
  const xs = [...new Set([x + bounds.minX, x + bounds.maxX, ...rectangles.flatMap(rectangle => [rectangle.x, rectangle.x + rectangle.w])])].sort((a, b) => a - b), ys = [...new Set([y + bounds.minY, y + bounds.maxY, ...rectangles.flatMap(rectangle => [rectangle.y, rectangle.y + rectangle.d])])].sort((a, b) => a - b);
  for (let xi = 0; xi < xs.length - 1; xi += 1) for (let yi = 0; yi < ys.length - 1; yi += 1) { const cell: Rect = { x: xs[xi], y: ys[yi], w: xs[xi + 1] - xs[xi], d: ys[yi + 1] - ys[yi] }; if (cell.w <= EPSILON || cell.d <= EPSILON) continue; const covered = rectangles.some(rectangle => rectangle.x <= cell.x + EPSILON && rectangle.x + rectangle.w >= cell.x + cell.w - EPSILON && rectangle.y <= cell.y + EPSILON && rectangle.y + rectangle.d >= cell.y + cell.d - EPSILON); const overlaps = base ? polygonsOverlap(base, rectPolygon(cell)) : circleRectOverlap(x, y, spec.width / 2, cell); if (!covered && overlaps) return false; }
  return true;
}
export function structureRects(structure: Structure): Rect[] { return structure.parts.map(part => ({ x: structure.x + part.x, y: structure.y + part.y, w: part.w, d: part.d })); }
function segmentDistance(a: Point, b: Point, c: Point, d: Point): number {
  const orient = (p: Point, q: Point, r: Point) => cross(p, q, r), on = (p: Point, q: Point, r: Point) => Math.abs(orient(p, q, r)) <= EPSILON && r.x >= Math.min(p.x, q.x) - EPSILON && r.x <= Math.max(p.x, q.x) + EPSILON && r.y >= Math.min(p.y, q.y) - EPSILON && r.y <= Math.max(p.y, q.y) + EPSILON;
  const intersects = (p: Point, q: Point, r: Point, s: Point) => (orient(p, q, r) * orient(p, q, s) < -EPSILON || on(p, q, r)) && (orient(r, s, p) * orient(r, s, q) < -EPSILON || on(r, s, p));
  const pointDistance = (p: Point, q: Point, r: Point) => { const dx = q.x - p.x, dy = q.y - p.y; if (Math.abs(dx) <= EPSILON && Math.abs(dy) <= EPSILON) return Math.hypot(r.x - p.x, r.y - p.y); const t = Math.max(0, Math.min(1, ((r.x - p.x) * dx + (r.y - p.y) * dy) / (dx * dx + dy * dy))); return Math.hypot(r.x - (p.x + t * dx), r.y - (p.y + t * dy)); };
  if (intersects(a, b, c, d)) return 0; return Math.min(pointDistance(a, b, c), pointDistance(a, b, d), pointDistance(c, d, a), pointDistance(c, d, b));
}
/** Horizontal edge-to-edge distance between two bases, for coherency checks. */
export function footprintDistance(a: FootprintSpec, ax: number, ay: number, b: FootprintSpec, bx: number, by: number): number {
  if (a.shape !== 'rectangle' && b.shape !== 'rectangle') return Math.max(0, Math.hypot(ax - bx, ay - by) - (a.width + b.width) / 2);
  if (a.shape !== 'rectangle' || b.shape !== 'rectangle') {
    const circle = a.shape === 'rectangle' ? b : a, rectangle = a.shape === 'rectangle' ? a : b, cx = a.shape === 'rectangle' ? bx : ax, cy = a.shape === 'rectangle' ? by : ay, rx = a.shape === 'rectangle' ? ax : bx, ry = a.shape === 'rectangle' ? ay : by;
    const theta = ((rectangle.facing ?? 0) * Math.PI) / 180, right = { x: Math.cos(theta), y: -Math.sin(theta) }, forward = { x: Math.sin(theta), y: Math.cos(theta) }, dx = cx - rx, dy = cy - ry, localX = dx * right.x + dy * right.y, localY = dx * forward.x + dy * forward.y;
    const nearestX = Math.max(-rectangle.width / 2, Math.min(localX, rectangle.width / 2)), halfDepth = (rectangle.depth ?? rectangle.width) / 2, nearestY = Math.max(-halfDepth, Math.min(localY, halfDepth));
    return Math.max(0, Math.hypot(localX - nearestX, localY - nearestY) - circle.width / 2);
  }
  const first = translatePolygon(footprintPolygon(a), ax, ay), second = translatePolygon(footprintPolygon(b), bx, by); if (polygonsOverlap(first, second)) return 0; let distance = Infinity;
  for (let ai = 0; ai < first.length; ai += 1) for (let bi = 0; bi < second.length; bi += 1) distance = Math.min(distance, segmentDistance(first[ai], first[(ai + 1) % first.length], second[bi], second[(bi + 1) % second.length]));
  return distance;
}
