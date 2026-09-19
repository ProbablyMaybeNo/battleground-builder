// Read-only: restore Top down, then find free rectangles for marker placement.
const L = ctx.live, P = ctx.live.page, h = ctx.h;
if (L.active) return { aborted: 'mission active' };
const readCamera = () => P.evaluate(() => (document.querySelector('[aria-label="Board readouts"]')?.textContent ?? '').match(/CAMERA\s*(\w+)/)?.[1] ?? null);
const out = { cameraBefore: await readCamera() };
if (out.cameraBefore !== 'TOP') {
  await h.ensurePanel('Camera panel'); await P.waitForTimeout(400);
  await L.click(P.getByRole('button', { name: 'Top down', exact: true })); await P.waitForTimeout(900);
  await h.ensurePanelClosed('Camera panel'); await P.waitForTimeout(300);
}
out.cameraAfter = await readCamera();
out.badge = await P.evaluate(() => (document.querySelector('.mode-badge')?.textContent ?? '').trim());
const geo = await P.evaluate(() => {
  const b = JSON.parse(localStorage.getItem('nexus.board.draft.v1'));
  const cells = new Set();
  for (const s of b.structures) for (const p of s.parts) for (let x = Math.floor(s.x + p.x); x < Math.ceil(s.x + p.x + p.w); x++) for (let y = Math.floor(s.y + p.y); y < Math.ceil(s.y + p.y + p.d); y++) cells.add(x + ',' + y);
  for (const m of b.markers) for (let x = Math.floor(m.x); x < Math.ceil(m.x + m.w); x++) for (let y = Math.floor(m.y); y < Math.ceil(m.y + m.d); y++) cells.add(x + ',' + y);
  const grid = [];
  for (let y = 0; y < b.depth; y++) { let row = ''; for (let x = 0; x < b.width; x++) row += cells.has(x + ',' + y) ? '#' : '.'; grid.push(String(y).padStart(2, '0') + ' ' + row); }
  return { width: b.width, depth: b.depth, grid, markers: b.markers.map(m => ({ type: m.type, x: m.x, y: m.y, w: m.w, d: m.d })), panels: [...document.querySelectorAll('[aria-label^="Toggle "]')].map(x => x.getAttribute('aria-label')) };
});
out.geo = geo;
return out;
