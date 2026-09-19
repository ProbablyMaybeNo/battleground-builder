// Read-only: what elements exist, and which building is the best host for
// M07-06's precondition (multi-floor building with attached elements).
const P = ctx.live.page;
return await P.evaluate(() => {
  const b = JSON.parse(localStorage.getItem('nexus.board.draft.v1'));
  const byId = Object.fromEntries(b.structures.map(s => [s.id, s.name]));
  const occupied = new Set();
  for (const s of b.structures) for (const p of s.parts)
    for (let x = Math.floor(s.x + p.x); x < Math.ceil(s.x + p.x + p.w); x++)
      for (let y = Math.floor(s.y + p.y); y < Math.ceil(s.y + p.y + p.d); y++) occupied.add(x + ',' + y);
  // A host needs clear ground just outside an edge so the click lands on the
  // building itself rather than a neighbour.
  const buildings = b.structures.filter(s => s.type === 'building').map(s => {
    const p = s.parts[0];
    const northClear = [...Array(Math.ceil(p.w)).keys()].every(i => !occupied.has((Math.floor(s.x) + i) + ',' + (Math.floor(s.y) - 1)));
    const southClear = [...Array(Math.ceil(p.w)).keys()].every(i => !occupied.has((Math.floor(s.x) + i) + ',' + (Math.ceil(s.y + p.d))));
    return { name: s.name, id: s.id, x: s.x, y: s.y, w: p.w, d: p.d, floors: s.floors, height: s.height, northClear, southClear };
  });
  return {
    elementCount: b.elements.length,
    markerCount: b.markers.length,
    elements: b.elements.map(e => ({ name: e.name, type: e.type, parent: byId[e.parentId] ?? null, floor: e.floor, side: e.side, x: e.x, y: e.y, placement: e.placement ?? 'edge' })),
    buildings,
    camera: (document.querySelector('[aria-label="Board readouts"]')?.textContent ?? '').replace(/\s+/g, ' ').trim(),
  };
});
