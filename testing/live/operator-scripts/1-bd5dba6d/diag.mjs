const L = ctx.live, P = ctx.live.page;
const coords = await import('file:///C:/Users/Admin/AppData/Local/Temp/claude/D--AI-Workstation-Battleground-builder/bd5dba6d-d379-4b65-8283-39bd457c75c8/scratchpad/coords.mjs');
// Why did calibration fail? Sample the readout directly at the three points it uses.
const samples = [];
for (const [sx, sy] of [[620, 300], [980, 300], [620, 640]]) {
  await P.mouse.move(sx, sy, { steps: 4 });
  await P.waitForTimeout(150);
  samples.push({ sx, sy, readout: await P.evaluate(() => document.querySelector('.coordinates')?.textContent ?? null) });
}
const view = await P.evaluate(() => ({
  readouts: document.querySelector('[aria-label="Board readouts"]')?.textContent ?? null,
  coordsPresent: Boolean(document.querySelector('.coordinates')),
  badge: document.querySelector('.mode-badge')?.textContent?.trim() ?? null,
  panel: document.querySelector('aside[id^="workspace-panel-"]')?.getAttribute('aria-label') ?? null,
  inspectorText: (document.querySelector('.inspector')?.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 120),
  selectedCount: (() => {
    const t = (document.querySelector('.inspector')?.textContent || '').replace(/\s+/g, ' ');
    const m = t.match(/(\d+)\s+objects selected/);
    return m ? Number(m[1]) : null;
  })(),
}));
const board = await P.evaluate(() => {
  const b = JSON.parse(localStorage.getItem('nexus.board.draft.v1'));
  return {
    name: b.name, width: b.width, depth: b.depth,
    structures: b.structures.length, markers: b.markers.length, elements: b.elements.length,
    names: b.structures.map(s => s.name).join(', ').slice(0, 200),
  };
});
const retry = await coords.calibrate(P);
return { samples, view, board, calibrationRetry: retry ? { ok: true, xCoef: retry.xCoef, yCoef: retry.yCoef } : { ok: false } };
