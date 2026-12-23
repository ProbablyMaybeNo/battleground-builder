import { type Board, emptyBoard, kinds, markerNames, placementError, exteriorEdges, elementFits, wallAttachmentFits, groundLayer, MAX_SYMBOL_LENGTH } from './model';
const number = (v: unknown, min: number, max: number, integer = false): v is number => typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max && (!integer || Number.isInteger(v));
const text = (v: unknown, max = 200): v is string => typeof v === 'string' && v.length <= max;
const color = (v: unknown) => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v);
const assert = (v: unknown, message: string) => { if (!v) throw Error(`Invalid board: ${message}`); };
export function parseBoard(raw: string): Board {
  assert(raw.length <= 5_000_000, 'file exceeds 5 MB.');
  const b = JSON.parse(raw) as Board;
  assert(b && b.version === 1, 'unsupported file version.');
  assert(text(b.name) && number(b.width, 4, 120, true) && number(b.depth, 4, 120, true), 'name or dimensions (4–120 inches).');
  assert(b.grid && typeof b.grid.snap === 'boolean' && typeof b.grid.visible === 'boolean', 'grid configuration.');
  assert(['teal', 'slate'].includes(b.appearance), 'appearance.');
  // Earlier version-1 boards predate the expanded terrain catalog.
  if (b.types && typeof b.types === 'object') {
    const defaults = emptyBoard().types;
    for (const kind of ['ruins', 'scatter', 'obstacle', 'road', 'water', 'woods'] as const) {
      if (!Object.hasOwn(b.types, kind)) b.types[kind] = defaults[kind];
    }
  }
  assert(b.types && kinds.every(k => b.types[k] && text(b.types[k].name) && color(b.types[k].color) && number(b.types[k].height, 0.25, 36)), 'structure types.');
  assert(Array.isArray(b.structures) && b.structures.length <= 2000 && Array.isArray(b.elements) && b.elements.length <= 10000 && Array.isArray(b.markers) && b.markers.length <= 2000, 'object collections.');
  const ids = new Set<string>();
  for (const e of [...b.structures, ...b.elements, ...b.markers]) { assert(e && text(e.id, 100) && e.id.length > 0 && !ids.has(e.id) && text(e.name), 'unique IDs or names.'); ids.add(e.id); }
  for (const entity of [...b.structures, ...b.elements, ...b.markers]) if (entity.rules !== undefined) {
    const validId = (value: unknown) => typeof value === 'string' && /^[a-zA-Z0-9][a-zA-Z0-9_.:-]{0,99}$/.test(value);
    assert(entity.rules && validId(entity.rules.systemId) && validId(entity.rules.cardId), 'rules profile binding.');
    const parameters = entity.rules.parameters;
    if (parameters !== undefined) {
      assert(parameters && typeof parameters === 'object' && !Array.isArray(parameters), 'rules profile parameters.');
      const entries = Object.entries(parameters);
      assert(entries.length <= 32 && entries.every(([key, value]) => validId(key) &&
        (text(value, 200) || typeof value === 'boolean' || typeof value === 'number' && Number.isFinite(value))), 'rules profile parameters.');
    }
  }
  for (const entity of [...b.structures, ...b.markers]) assert(entity.symbol === undefined || (text(entity.symbol, 16) && entity.symbol.trim().length > 0 && Array.from(entity.symbol).length <= MAX_SYMBOL_LENGTH), 'symbol (1–2 characters).');
  for (const s of b.structures) {
    assert(kinds.includes(s.type) && number(s.x, 0, b.width) && number(s.y, 0, b.depth) && number(s.floors, 1, 12, true) && number(s.height, 0.25, 36) && number(s.opacity, 0.1, 1) && (s.color === undefined || color(s.color)), 'structure properties.');
    assert(s.type !== 'building' || s.height === s.floors * 3, 'building height must equal floors × 3 inches.');
    assert(Array.isArray(s.parts) && s.parts.length > 0 && s.parts.length <= 200, 'footprint parts.');
    for (const p of s.parts) assert(p && number(p.x, -120, 120) && number(p.y, -120, 120) && number(p.w, 0.25, 120) && number(p.d, 0.25, 120), 'footprint dimensions.');
  }
  for(const s of b.structures){if(groundLayer(s))s.floors=1;if(s.type==='woods'){const d=Math.min(s.parts[0].w,s.parts[0].d);s.parts=[{...s.parts[0],w:d,d}];}}
  assert(!placementError(b, b.structures), 'overlapping or out-of-bounds structures.');
  for (const e of b.elements) {
    const s = b.structures.find(s => s.id === e.parentId);
    assert(s && ['access', 'doorway', 'window', 'wall'].includes(e.type) && ['north', 'east', 'south', 'west'].includes(e.side) && number(e.x, -120, 120) && number(e.y, -120, 120) && number(e.floor, 1, s.floors, true) && number(e.width, 0.25, 120), 'attached element.');
    assert(e.placement === undefined || e.placement === 'edge' || e.placement === 'interior', 'element placement.');
    assert(e.autoLength === undefined || (e.type === 'wall' && e.placement === 'interior' && typeof e.autoLength === 'boolean'), 'wall length mode.');
    assert(elementFits(s!,e), 'interior element outside its building.');
    // Internal edges may remain after a join, but every element must touch its parent footprint.
    assert(s!.parts.some(p => e.x >= p.x - 0.001 && e.x <= p.x + p.w + 0.001 && e.y >= p.y - 0.001 && e.y <= p.y + p.d + 0.001), 'element position.');
    assert(exteriorEdges(s!).length > 0, 'empty footprint.');
  }
  for (const e of b.elements) if(e.wallId!==undefined) { const wall=b.elements.find(w=>w.id===e.wallId); assert(text(e.wallId,100)&&wall&&wallAttachmentFits(e,wall), 'interior wall attachment.'); }
  for(const m of b.markers)if(m.type==='objective')m.d=m.w;
  for (const m of b.markers) assert(Object.hasOwn(markerNames, m.type) && number(m.x, 0, b.width) && number(m.y, 0, b.depth) && number(m.w, 0.25, b.width) && number(m.d, 0.25, b.depth) && m.x + m.w <= b.width && m.y + m.d <= b.depth && color(m.color) && text(m.notes, 4000), 'marker properties.');
  for (const marker of b.markers) if (marker.elevation !== undefined) assert(['loot','poi'].includes(marker.type) && number(marker.elevation, 0, 72), 'marker elevation.');
  for (const entity of [...b.markers,...b.structures]) if (entity.rulesLinks !== undefined) {
    assert((entity.type === 'terminal' || entity.rules) && Array.isArray(entity.rulesLinks) && entity.rulesLinks.length <= 3 &&
      new Set(entity.rulesLinks).size === entity.rulesLinks.length && entity.rulesLinks.every(id => text(id, 100) && id !== entity.id), 'board rule links.');
    entity.rulesLinks = entity.rulesLinks.filter(id => ids.has(id));
  }
  return b;
}
export const DRAFT_KEY = 'nexus.board.draft.v1';
export const CHECKPOINT_KEY = 'nexus.board.checkpoint.v1';
export const SAVE_KEY = 'nexus.board.saved.v1';
export function exportBoard(board: Board) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(board, null, 2)], { type: 'application/json' }));
  const a = document.createElement('a'); a.href = url; a.download = `${board.name.replace(/[^a-z0-9]+/gi, '-').toLowerCase() || 'board'}.nexus.json`; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
}
