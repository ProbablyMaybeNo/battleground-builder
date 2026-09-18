// Reattach a visible Chrome to the existing LiveSession after the browser was
// lost (2026-09-17 16:56Z page-closed, no mission active). Relaunches on the SAME
// profile directory, so the carried-forward board in localStorage survives, and
// replays everything startLiveSession and the driver's watch() install on a new
// context: tracing, video, cursor/caption init script, diagnostics listeners and
// main-frame navigation logging. The run directory and mission ledger continue.
const L = ctx.live;
if (!L) return { aborted: 'no live session object' };
if (L.active) return { aborted: 'a mission is active: ' + L.active.id };
const { join } = await import('node:path');
const { chromium } = await import('file:///D:/AI-Workstation/Battleground-builder-live-qa/node_modules/playwright/index.mjs');

let oldClose = null;
try { await L.context.close(); oldClose = 'closed'; } catch (e) { oldClose = String(e && e.message ? e.message : e).slice(0, 200); }

const width = L.data.provenance.width, height = L.data.provenance.height, directory = L.directory;
// Chrome 153 + Playwright 1.63: a persistent profile relaunched after a Playwright download
// crashes the browser process on its next download, because History still lists downloads
// whose playwright-artifacts-* folder was deleted when the previous browser closed.
// Reproduced on a fresh profile and fixed by clearing the download rows before relaunch.
const { execFileSync } = await import('node:child_process');
const historyCleanup = execFileSync('py', ['-3.13', '-c', [
  'import sqlite3, sys, os',
  'p = sys.argv[1]',
  'db = sqlite3.connect(p) if os.path.exists(p) else None',
  'n = db.execute("select count(*) from downloads").fetchone()[0] if db else 0',
  '[db.execute(f"delete from {t}") for t in ("downloads_slices", "downloads_url_chains", "downloads")] if db else None',
  'db and (db.commit(), db.close())',
  'print(n)',
].join(String.fromCharCode(10)), join(directory, 'profile', 'Default', 'History')], { encoding: 'utf8' }).trim();
const extra = ctx.vars.reattachOptions || {};
if (extra.downloadsPath) (await import('node:fs')).mkdirSync(extra.downloadsPath, { recursive: true });
const context = await chromium.launchPersistentContext(join(directory, 'profile'), {
  channel: 'chrome', headless: false, slowMo: 250, viewport: { width, height },
  recordVideo: { dir: join(directory, 'video'), size: { width, height } },
  ...extra,
});
await context.tracing.start({ screenshots: true, snapshots: true, sources: false });
await context.addInitScript(() => {
  document.addEventListener('DOMContentLoaded', () => {
    const cursor = document.createElement('div');
    cursor.style.cssText = 'position:fixed;width:18px;height:18px;border:3px solid #ffce39;border-radius:50%;pointer-events:none;z-index:2147483647;transform:translate(-50%,-50%);box-shadow:0 0 3px black;';
    cursor.setAttribute('aria-hidden', 'true');
    const caption = document.createElement('div'); caption.dataset.qaCaption = '';
    caption.style.cssText = 'position:fixed;bottom:2px;left:32%;max-width:45%;padding:3px 8px;background:#111;color:#ffce39;font:12px monospace;pointer-events:none;z-index:2147483647;';
    caption.setAttribute('aria-hidden', 'true'); caption.textContent = 'QA observation window';
    document.body.append(cursor, caption);
    document.addEventListener('pointermove', e => { cursor.style.left = e.clientX + 'px'; cursor.style.top = e.clientY + 'px'; }, true);
    document.addEventListener('pointerdown', () => cursor.style.background = '#ffce3966', true);
    document.addEventListener('pointerup', () => cursor.style.background = 'transparent', true);
  });
});

const listen = (page) => {
  page.on('console', m => { if (['error', 'warning'].includes(m.type())) L.diagnostic(m.type(), m.text()); });
  page.on('pageerror', e => L.diagnostic('exception', e.message));
  page.on('requestfailed', r => L.diagnostic('network', `${r.url()} ${r.failure()?.errorText}`));
  page.on('response', r => { if (r.status() >= 400) L.diagnostic('http', `${r.status()} ${r.url()}`); });
  page.on('download', async download => {
    const file = `${Date.now()}-${download.suggestedFilename().replace(/[^a-zA-Z0-9._-]/g, '_')}`;
    try { await download.saveAs(join(directory, file)); L.event('download', { file }); }
    catch (e) { L.diagnostic('download', String(e)); }
  });
  page.on('framenavigated', (frame) => {
    if (frame !== page.mainFrame()) return;
    L.event('navigation', { url: frame.url(), mission: L.active?.id ?? null });
    if (frame.url() === 'about:blank' && L.active) L.diagnostic('navigation', 'Main frame navigated to about:blank');
  });
  page.on('crash', () => L.diagnostic('page', 'Page crashed'));
  page.on('close', () => L.event('page-closed', { mission: L.active?.id ?? null }));
};
context.pages().forEach(listen);
context.on('page', listen);

L.context = context;
L.page = context.pages()[0] ?? await context.newPage();
L.page.setDefaultTimeout(10000);
L.event('session-reattached', { reason: ctx.vars.reattachReason || 'Browser relaunched on the same profile; no mission active.', options: extra, oldClose, clearedDownloadRows: historyCleanup });

// Rebind helpers whose closures captured the dead page.
const h = ctx.h;
h.typesTab = async () => {
  const P = ctx.live.page;
  await h.ensurePanel('Structures panel');
  const tab = P.locator('aside[id^="workspace-panel-"] button').filter({ hasText: 'Structure types' }).first();
  if ((await tab.count()) && (await tab.getAttribute('aria-pressed')) !== 'true') {
    await ctx.live.click(tab);
    await P.waitForTimeout(300);
  }
};

await L.page.goto(L.data.provenance.baseURL);
await L.page.waitForTimeout(2500);
const state = await L.page.evaluate(() => {
  const b = JSON.parse(localStorage.getItem('nexus.board.draft.v1'));
  const host = b.structures.find(s => s.name === 'Building 01');
  return {
    url: location.href,
    counts: { structures: b.structures.length, elements: b.elements.length, markers: b.markers.length },
    host: host ? { id: host.id, x: host.x, y: host.y, floors: host.floors, parts: host.parts } : null,
    hostElements: host ? b.elements.filter(e => e.parentId === host.id || e.structureId === host.id).map(e => ({ id: e.id, type: e.type, floor: e.floor, x: e.x, y: e.y, width: e.width, rotation: e.rotation, wallId: e.wallId ?? null, edge: e.edge ?? null })) : null,
    elementKeys: b.elements.length ? Object.keys(b.elements[0]) : [],
    markers: b.markers.map(m => ({ type: m.type, x: m.x, y: m.y, name: m.name })),
    badge: (document.querySelector('.mode-badge')?.textContent ?? '').trim(),
    readouts: document.querySelector('[aria-label="Board readouts"]')?.textContent ?? null,
    cursorInstalled: !!document.querySelector('[data-qa-caption]'),
  };
});
return { oldClose, clearedDownloadRows: historyCleanup, pages: context.pages().length, state };
