// M21-04 - 3D workspace failure boundary (fault injection). A second, visible Chrome is launched with WebGL disabled
// (--disable-webgl --disable-webgl2 --disable-3d-apis) on the same preview build; App.tsx's error boundary should render
// "The 3D workspace could not start" with a "Reload workspace" button. Its screenshots are saved to the run folder; the step
// before/after screenshots show the unchanged main tab.
if (L.active) return { aborted: 'mission active: ' + L.active.id };
const path = await import('node:path');
const { chromium } = await import('file:///D:/AI-Workstation/Battleground-builder-live-qa/node_modules/playwright/index.mjs');
const out = {};
let browser = null, pg = null;

L.startMission('M21-04');

const c1 = {};
await L.step('Launch a separate Chrome with WebGL disabled (--disable-webgl --disable-webgl2 --disable-3d-apis), open http://127.0.0.1:5231/, confirm WebGL is unavailable, and read the workspace', 'With WebGL unavailable the app shows "The 3D workspace could not start" instead of a blank page', async () => {
  browser = await chromium.launch({ channel: 'chrome', headless: false, args: ['--disable-webgl', '--disable-webgl2', '--disable-3d-apis'] });
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  pg = await context.newPage();
  const logs = []; pg.on('console', m => { if (['error', 'warning'].includes(m.type())) logs.push(m.type() + ': ' + m.text().slice(0, 160)); }); pg.on('pageerror', e => logs.push('pageerror: ' + String(e).slice(0, 160)));
  await pg.goto('http://127.0.0.1:5231/', { waitUntil: 'load' }); await pg.waitForTimeout(4000);
  c1.webgl = await pg.evaluate(() => { const c = document.createElement('canvas'); return { webgl: !!c.getContext('webgl'), webgl2: !!document.createElement('canvas').getContext('webgl2') }; });
  c1.page = await pg.evaluate(() => ({ error: document.querySelector('.canvas-error h2')?.textContent ?? null, hint: document.querySelector('.canvas-error p')?.textContent ?? null, reload: [...document.querySelectorAll('.canvas-error button')].map(b => b.textContent.trim()), brand: document.querySelector('header small')?.textContent ?? null, rail: [...document.querySelectorAll('button[aria-label^="Toggle "]')].length, canvases: document.querySelectorAll('canvas').length, bodyText: document.body.innerText.replace(/\s+/g, ' ').slice(0, 200) }));
  await pg.screenshot({ path: path.join(L.directory, 'M21-04-webgl-off.png') });
  c1.logs = logs.slice(0, 8);
});
L.observe(`WebGL in the fault browser ${JSON.stringify(c1.webgl)}. Page ${JSON.stringify(c1.page)}. Console errors/warnings ${JSON.stringify(c1.logs)}. Screenshot M21-04-webgl-off.png.`);

const c2 = {};
await L.step('In the WebGL-disabled browser: press "Reload workspace" and read the page again; then open the Board panel and the Library panel from the rail and read their content; close the fault browser', '"Reload workspace" is present and the rest of the UI stays usable', async () => {
  if (!pg) { c2.skipped = 'no fault browser'; return; }
  const rb = pg.locator('.canvas-error button', { hasText: /^Reload workspace$/ });
  c2.reloadCount = await rb.count();
  if (c2.reloadCount === 1 && await rb.isVisible()) { await Promise.all([pg.waitForEvent('load', { timeout: 15000 }).catch(() => null), rb.click()]); await pg.waitForTimeout(3500); c2.reloaded = true; }
  c2.afterReload = await pg.evaluate(() => ({ error: document.querySelector('.canvas-error h2')?.textContent ?? null, reload: [...document.querySelectorAll('.canvas-error button')].map(b => b.textContent.trim()) }));
  const open = async (label) => { const b = pg.locator(`button[aria-label="${label}"]`); if ((await b.count()) !== 1 || !(await b.isVisible())) return { label, state: 'unavailable' }; await b.click(); await pg.waitForTimeout(700); const r = await pg.evaluate(() => { const a = document.querySelector('aside[id^="workspace-panel-"]'); return a ? { panel: a.getAttribute('aria-label'), text: a.innerText.replace(/\s+/g, ' ').slice(0, 160), buttons: a.querySelectorAll('button').length } : null; }); return { label, state: 'opened', ...r }; };
  c2.board = await open('Toggle Board panel');
  c2.library = await open('Toggle Library panel');
  const cat = pg.locator('nav[aria-label="Library categories"] button').first();
  if ((await cat.count()) === 1 && await cat.isVisible()) { await cat.click(); await pg.waitForTimeout(500); c2.libraryCategory = await pg.evaluate(() => document.querySelector('nav[aria-label="Library categories"] button[aria-pressed="true"]')?.textContent ?? null); }
  await pg.screenshot({ path: path.join(L.directory, 'M21-04-webgl-off-panels.png') });
  await browser.close(); browser = null;
});
L.observe(`Reload workspace buttons ${c2.reloadCount}; reloaded ${c2.reloaded}; after reload ${JSON.stringify(c2.afterReload)}. Board panel ${JSON.stringify(c2.board)}. Library panel ${JSON.stringify(c2.library)}; category ${c2.libraryCategory}. Screenshot M21-04-webgl-off-panels.png. Fault browser closed.${c2.skipped ? ' SKIPPED ' + c2.skipped : ''}`);
if (browser) await browser.close().catch(() => {});

out.c1 = c1; out.c2 = c2;
out.diagnostics = L.active.errors;
out.interactions = L.active.interactions.map(x => ({ n: x.number, error: x.error ?? null }));
return out;
