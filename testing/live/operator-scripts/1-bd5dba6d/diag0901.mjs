// Read-only diagnosis: which M09-01 placements landed, which did not, and what
// the app said. Records no interaction and changes nothing.
const L = ctx.live, P = ctx.live.page;
const elements = await P.evaluate(() => {
  const b = JSON.parse(localStorage.getItem('nexus.board.draft.v1'));
  const byId = Object.fromEntries(b.structures.map(s => [s.id, s.name]));
  return b.elements.map(e => ({
    name: e.name, type: e.type, parent: byId[e.parentId] ?? null,
    placement: e.placement ?? 'edge', floor: e.floor, side: e.side,
    x: e.x, y: e.y, width: e.width, wallId: e.wallId ?? null,
  }));
});
const host = await P.evaluate(() => {
  const b = JSON.parse(localStorage.getItem('nexus.board.draft.v1'));
  const s = b.structures.find(x => x.name === 'Building 01');
  return s ? { id: s.id, x: s.x, y: s.y, parts: s.parts, floors: s.floors } : null;
});
return {
  active: L.active ? L.active.id : null,
  status: L.active ? L.active.status : null,
  interactions: L.active ? L.active.interactions.map(s => ({
    n: s.number, label: s.label, error: s.error ?? null,
    observed: (s.observed || '').slice(0, 320),
  })) : [],
  assessments: L.active ? Object.entries(L.active.assessments).map(([k, v]) => k + ':' + v.status) : [],
  host,
  hostElements: elements.filter(e => e.parent === 'Building 01'),
  totalElements: elements.length,
  ui: await P.evaluate(() => ({
    notice: document.querySelector('.status-notice')?.textContent ?? null,
    modeBadge: (document.querySelector('.mode-badge')?.textContent ?? '').trim(),
    inspectorTitle: document.querySelector('.inspector .panel-header h2')?.textContent ?? null,
    placementTabs: [...document.querySelectorAll('.inspector button')]
      .filter(b => /Exterior edges|Inside building/.test(b.textContent || ''))
      .map(b => (b.textContent || '').trim() + '=' + b.getAttribute('aria-pressed')),
    floorTabs: [...document.querySelectorAll('.inspector [aria-label^="Select floor"]')]
      .map(b => b.getAttribute('aria-label') + '=' + b.getAttribute('aria-pressed')),
  })),
};
