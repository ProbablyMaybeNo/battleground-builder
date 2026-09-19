const P = ctx.live.page;
return await P.evaluate(() => {
  const b = JSON.parse(localStorage.getItem('nexus.board.draft.v1'));
  const box = { x0: 0, y0: 4, x1: 22, y1: 13 };
  const span = (s) => ({ x0: s.x, y0: s.y, x1: s.x + s.parts[0].w, y1: s.y + s.parts[0].d });
  const contained = [], intersecting = [];
  for (const s of b.structures) {
    const q = span(s);
    if (q.x0 >= box.x0 && q.y0 >= box.y0 && q.x1 <= box.x1 && q.y1 <= box.y1) contained.push(s.name);
    if (q.x0 < box.x1 && q.x1 > box.x0 && q.y0 < box.y1 && q.y1 > box.y0) intersecting.push(s.name + ' (' + q.x0 + ',' + q.y0 + '-' + q.x1 + ',' + q.y1 + ')');
  }
  return {
    box,
    containedCount: contained.length,
    contained,
    intersectingCount: intersecting.length,
    intersecting,
    markers: b.markers.length,
    elements: b.elements.length,
    note: 'app reported 7 selected',
  };
});
