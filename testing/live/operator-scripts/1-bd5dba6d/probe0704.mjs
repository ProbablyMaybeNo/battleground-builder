const P = ctx.live.page;
return await P.evaluate(() => {
  const b = JSON.parse(localStorage.getItem('nexus.board.draft.v1'));
  const list = b.structures.map(s => ({
    name: s.name, type: s.type, x: s.x, y: s.y,
    w: s.parts[0].w, d: s.parts[0].d, parts: s.parts.length,
    height: s.height, floors: s.floors, diameter: s.diameter ?? null,
  }));
  // occupancy so I can pick a resize that must collide, and one that must not
  const occupied = new Set();
  for (const s of b.structures) for (const p of s.parts)
    for (let x = Math.floor(p.x); x < Math.ceil(p.x + p.w); x++)
      for (let y = Math.floor(p.y); y < Math.ceil(p.y + p.d); y++) occupied.add(x + ',' + y);
  // for each structure, how far can it widen before hitting something or the edge?
  const room = list.map(s => {
    let free = 0;
    for (let x = Math.ceil(s.x + s.w); x < b.width; x++) {
      let blocked = false;
      for (let y = Math.floor(s.y); y < Math.ceil(s.y + s.d); y++) if (occupied.has(x + ',' + y)) blocked = true;
      if (blocked) break;
      free++;
    }
    return { name: s.name, type: s.type, x: s.x, y: s.y, w: s.w, d: s.d, freeToRight: free, edgeAt: b.width };
  });
  return {
    board: { width: b.width, depth: b.depth, types: Object.keys(b.types || {}) },
    woods: list.filter(s => s.type === 'woods'),
    structures: list,
    room: room.sort((a, c) => a.freeToRight - c.freeToRight).slice(0, 10),
    snap: (document.querySelector('[aria-label="Board readouts"]')?.textContent ?? '').replace(/\s+/g, ' ').trim(),
  };
});
