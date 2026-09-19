if (L.active) return { aborted: 'mission active: ' + L.active.id };
const path = await import('node:path');
const { chromium } = await import('file:///D:/AI-Workstation/Battleground-builder-retest-6c5c475/node_modules/playwright/index.mjs');
const out = {};
let browser = null, pg = null;
L.startMission('M22-15');
const c1 = {};
await L.step('Launch a separate Chrome with WebGL disabled (--disable-webgl --disable-webgl2 --disable-3d-apis), open http://127.0.0.1:5231/, confirm WebGL is unavailable, and read the workspace', 'The app shows "The 3D workspace could not start" with a "Reload workspace" button instead of a blank page', async () => {
  browser = await chromium.launch({ channel: 'chrome', headless: false, args: ['--disable-webgl', '--disable-webgl2', '--disable-3d-apis'] });
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  pg = await context.newPage(); ctx.vars.faultPage = pg; ctx.vars.faultBrowser = browser;
  const logs = []; pg.on('console', m => { if (['error', 'warning'].includes(m.type())) logs.push(m.type() + ': ' + m.text().slice(0, 160)); }); pg.on('pageerror', e => logs.push('pageerror: ' + String(e).slice(0, 160)));
  await pg.goto('http://127.0.0.1:5231/', { waitUntil: 'load' }); await pg.waitForTimeout(4000);
  c1.webgl = await pg.evaluate(() => ({ webgl: !!document.createElement('canvas').getContext('webgl'), webgl2: !!document.createElement('canvas').getContext('webgl2') }));
  c1.page = await pg.evaluate(() => ({ error: document.querySelector('.canvas-error h2')?.textContent ?? null, hint: document.querySelector('.canvas-error p')?.textContent ?? null, reload: [...document.querySelectorAll('.canvas-error button')].map(b => b.textContent.trim()), brand: document.querySelector('header small')?.textContent ?? null, rail: [...document.querySelectorAll('button[aria-label^="Toggle "]')].length, canvases: document.querySelectorAll('canvas').length, status: document.querySelector('.status-notice')?.textContent ?? null, bodyText: document.body.innerText.replace(/\s+/g, ' ').slice(0, 220) }));
  await pg.screenshot({ path: path.join(L.directory, 'M22-15-webgl-off.png') });
  c1.logs = logs.slice(0, 8); ctx.vars.faultLogs = logs;
});
L.observe(`WebGL in the fault browser ${JSON.stringify(c1.webgl)}. Page ${JSON.stringify(c1.page)}. Console errors/warnings ${JSON.stringify(c1.logs)}. Screenshot M22-15-webgl-off.png.`);
const c2 = {};
await L.step('In the WebGL-disabled browser press "Reload workspace", then open the Board and Library panels from the rail; close the fault browser', 'The control works and the rest of the UI stays usable', async () => {
  pg = ctx.vars.faultPage; browser = ctx.vars.faultBrowser;
  if (!pg) { c2.skipped = 'no fault browser'; return; }
  const rb = pg.locator('.canvas-error button', { hasText: /^Reload workspace$/ });
  c2.reloadCount = await rb.count();
  if (c2.reloadCount === 1 && await rb.isVisible()) { await Promise.all([pg.waitForEvent('load', { timeout: 15000 }).catch(() => null), rb.click()]); await pg.waitForTimeout(3500); c2.reloaded = true; }
  c2.afterReload = await pg.evaluate(() => ({ error: document.querySelector('.canvas-error h2')?.textContent ?? null, reload: [...document.querySelectorAll('.canvas-error button')].map(b => b.textContent.trim()) }));
  for (const name of ['Board panel', 'Library panel']) { const b = pg.locator(`button[aria-label="Toggle ${name}"]`); if ((await b.count()) === 1) { await b.click(); await pg.waitForTimeout(900); } c2[name] = await pg.evaluate(() => { const a = document.querySelector('aside[id^="workspace-panel-"]'); return a ? { label: a.getAttribute('aria-label'), buttons: a.querySelectorAll('button').length, text: a.innerText.replace(/\s+/g, ' ').slice(0, 90) } : null; }); }
  await pg.screenshot({ path: path.join(L.directory, 'M22-15-webgl-off-panels.png') });
  c2.logs = (ctx.vars.faultLogs || []).slice(0, 10);
  await browser.close(); ctx.vars.faultPage = null; ctx.vars.faultBrowser = null;
});
L.observe(`"Reload workspace" buttons ${c2.reloadCount}; pressed ${!!c2.reloaded}; after the reload ${JSON.stringify(c2.afterReload)}. Board panel ${JSON.stringify(c2['Board panel'])}; Library panel ${JSON.stringify(c2['Library panel'])}. Console ${JSON.stringify(c2.logs)}. Screenshot M22-15-webgl-off-panels.png. Fault browser closed.`);
const c3 = {};
await L.step('Control: in the main test browser (WebGL available) read the workspace for a fallback and a rendering canvas', 'The board renders normally and no fallback is shown', async () => {
  c3.main = await P.evaluate(() => { const c = document.querySelector('canvas'); const gl = c ? (c.getContext('webgl2') || c.getContext('webgl')) : null; return { fallback: document.querySelector('.canvas-error h2')?.textContent ?? null, canvases: document.querySelectorAll('canvas').length, canvasSize: c ? c.width + 'x' + c.height : null, webglContext: !!gl, brand: document.querySelector('header small')?.textContent ?? null }; });
});
L.observe(`Main browser: ${JSON.stringify(c3.main)}.`);
out.c1 = c1; out.c2 = c2; out.c3 = c3; out.errors = L.active.errors;
return out;
