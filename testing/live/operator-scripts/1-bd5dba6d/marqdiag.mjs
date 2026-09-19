const L = ctx.live, P = ctx.live.page;
const info = await P.evaluate(() => {
  const b = JSON.parse(localStorage.getItem('nexus.board.draft.v1'));
  const cells = new Set();
  const occupants = {};
  for (const s of b.structures) for (const part of s.parts || []) {
    for (let x = Math.floor(s.x + part.x); x < Math.ceil(s.x + part.x + part.w); x++)
      for (let y = Math.floor(s.y + part.y); y < Math.ceil(s.y + part.y + part.d); y++) {
        cells.add(x + ',' + y);
        occupants[x + ',' + y] = s.name;
      }
  }
  // Is my marquee start corner (3,2) inside a structure? Which one?
  const startOccupant = occupants['3,2'] ?? null;
  // Find an empty start cell whose diagonal sweep still covers several structures.
  let bestStart = null;
  for (let x = 0; x < 12 && !bestStart; x++) for (let y = 0; y < 12 && !bestStart; y++) {
    if (cells.has(x + ',' + y)) continue;
    let clear = true;
    for (let dx = 0; dx <= 1 && clear; dx++) for (let dy = 0; dy <= 1 && clear; dy++) if (cells.has((x + dx) + ',' + (y + dy))) clear = false;
    if (clear) bestStart = { x, y };
  }
  return {
    startOccupant,
    building06: b.structures.filter(s => /Building 06/.test(s.name)).map(s => ({ name: s.name, x: s.x, y: s.y, parts: s.parts })),
    bestStart,
    structures: b.structures.length,
    positions: b.structures.map(s => s.name + '@' + s.x + ',' + s.y).join(' | ').slice(0, 400),
    selectionBoxSelectors: {
      byAria: document.querySelectorAll('[aria-label="Selection box"]').length,
      byClass: document.querySelectorAll('.marquee, .selection-box').length,
    },
  };
});
return { info, missionInteractions: L.active ? L.active.interactions.length : null };
