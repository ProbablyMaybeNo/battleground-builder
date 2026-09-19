// Read-only: does any edge-sharing building pair exist for M08-01's join, and
// where is there clear space to build one? Mirrors model.ts touches()/joinError().
const P = ctx.live.page;
return await P.evaluate(() => {
  const b = JSON.parse(localStorage.getItem('nexus.board.draft.v1'));
  const EPS = 1e-5;
  const rects = (s) => s.parts.map(p => ({ x: p.x + s.x, y: p.y + s.y, w: p.w, d: p.d }));
  const touches = (a, c) => rects(a).some(r => rects(c).some(q =>
    ((Math.abs(r.x + r.w - q.x) < EPS || Math.abs(q.x + q.w - r.x) < EPS) && Math.min(r.y + r.d, q.y + q.d) > Math.max(r.y, q.y) + EPS) ||
    ((Math.abs(r.y + r.d - q.y) < EPS || Math.abs(q.y + q.d - r.y) < EPS) && Math.min(r.x + r.w, q.x + q.w) > Math.max(r.x, q.x) + EPS)));
  const buildings = b.structures.filter(s => s.type === 'building');
  const pairs = [];
  for (let i = 0; i < buildings.length; i++) for (let j = i + 1; j < buildings.length; j++) {
    const a = buildings[i], c = buildings[j];
    if (touches(a, c)) pairs.push({ a: a.name, b: c.name, aFloors: a.floors, bFloors: c.floors, sameFloors: a.floors === c.floors });
  }
  // Free rectangles for building a purpose-made join pair.
  const occupied = new Set();
  for (const s of b.structures) for (const p of s.parts)
    for (let x = Math.floor(s.x + p.x); x < Math.ceil(s.x + p.x + p.w); x++)
      for (let y = Math.floor(s.y + p.y); y < Math.ceil(s.y + p.y + p.d); y++) occupied.add(x + ',' + y);
  const freeRun = [];
  for (let y = 0; y < b.depth; y++) {
    for (let x = 0; x + 8 <= b.width; x++) {
      let ok = true;
      for (let dx = -1; dx <= 8 && ok; dx++) for (let dy = -1; dy <= 4 && ok; dy++) if (occupied.has((x + dx) + ',' + (y + dy))) ok = false;
      if (ok) { freeRun.push({ x, y, note: 'clear 8x4 with a 1in margin' }); break; }
    }
    if (freeRun.length >= 6) break;
  }
  return {
    buildingCount: buildings.length,
    buildings: buildings.map(s => ({ name: s.name, x: s.x, y: s.y, w: s.parts[0].w, d: s.parts[0].d, floors: s.floors, color: s.color ?? null, elements: b.elements.filter(e => e.parentId === s.id).length })),
    touchingPairs: pairs,
    joinReadyPairs: pairs.filter(p => p.sameFloors),
    freeRun,
    elements: b.elements.length,
    markers: b.markers.length,
  };
});
