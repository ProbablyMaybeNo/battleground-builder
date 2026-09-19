// M19-05 supplementary interaction: zoom the recorded board to inspect the movement line at action 2 against action 1.
if (!L.active || L.active.id !== 'M19-05') return { aborted: 'M19-05 not active' };
const path = await import('node:path');
const SB = () => P.locator('section[aria-label="Simulation batches"]');
const R = () => P.locator('dialog.authoring-dialog[open][aria-label="Battle replay"]');
const slide = async (n) => { const s = R().locator('input[aria-label="Replay action"]'); if ((await s.count()) !== 1 || !(await s.isVisible())) return 'unavailable'; await s.fill(String(n)); await P.waitForTimeout(800); return 'set ' + n; };
// Counts movement-yellow (#ffe66a) pixels in a screenshot, decoded on a detached canvas.
const yellow = (buf) => P.evaluate(async (b64) => { const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode(); const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const g = c.getContext('2d'); g.drawImage(img, 0, 0); const d = g.getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] > 235 && d[i + 1] > 205 && d[i + 1] < 245 && d[i + 2] > 70 && d[i + 2] < 150) n++; return n; }, buf.toString('base64'));
const x = {};
await L.step('Reopen the Seed 2 replay, zoom the recorded board with the mouse wheel, and compare the board at action 1 and action 2 (the first move)', 'The recorded board shows the movement line for the move frame', async () => {
  const li = SB().locator('li.automation-decision').filter({ hasText: /^Seed 2 · / });
  x.open = await press(li.locator('button', { hasText: /^Replay recorded battle$/ }));
  for (let i = 0; i < 40; i++) { await P.waitForTimeout(250); if ((await R().locator('input[aria-label="Replay action"]').count()) === 1) break; }
  const canvas = R().locator('section[aria-label="Recorded board"] canvas');
  if ((await canvas.count()) === 1 && await canvas.isVisible()) {
    await canvas.scrollIntoViewIfNeeded(); const b = await canvas.boundingBox();
    await P.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
    for (let i = 0; i < 6; i++) { await P.mouse.wheel(0, -250); await P.waitForTimeout(120); }
    x.zoomed = true;
  }
  const board = R().locator('section[aria-label="Recorded board"]');
  for (const n of [1, 2]) {
    x['slide' + n] = await slide(n);
    if ((await board.count()) === 1 && await board.isVisible()) { const shot = `M19-05-zoom-${String(n).padStart(3, '0')}.png`; const buf = await board.screenshot({ path: path.join(L.directory, shot) }); x['yellow' + n] = await yellow(buf); x['shot' + n] = shot; }
  }
  x.close = await press(R().locator('button[aria-label="Close Battle replay"]')); await P.waitForTimeout(600);
  x.dialogAfter = await P.evaluate(() => document.querySelector('dialog[open]')?.getAttribute('aria-label') ?? null);
});
L.observe(`Replay ${x.open}; zoomed ${x.zoomed}; ${x.slide1}: movement-yellow pixels ${x.yellow1} (${x.shot1}); ${x.slide2}: movement-yellow pixels ${x.yellow2} (${x.shot2}); close ${x.close}; open dialog after ${x.dialogAfter}.`);
x.interactions = L.active.interactions.map(i => ({ n: i.number, error: i.error ?? null }));
return x;
