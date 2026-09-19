// M21-01 - Responsive widths. Source: interface.css / styles.css media queries (<=1200 topbar and readouts; <=1100 with panel and
// inspector: inspector hidden, ".selection-handoff" "Edit selection · N selected" shown; <=900: ".board-information" "Board info" shown,
// terminal readouts after the first hidden, toolbar kbd hints hidden). Precondition built as recorded setup: the campaign board
// restored with Board files > "Load browser save" and a structure selected from Structures > On board.
if (L.active) return { aborted: 'mission active: ' + L.active.id };
const out = {};
const SIZES = [[1440, 900], [1200, 800], [1024, 720], [900, 700], [768, 600], [1024, 480]];
const PANELS = ['Toggle Board panel', 'Toggle Structures panel', 'Toggle Objects panel', 'Toggle Camera panel', 'Toggle Mechanics panel', 'Toggle Library panel', 'Toggle Battle panel', 'Toggle Field guide'];
const gv = async (loc) => (await loc.count()) === 1 && await loc.isVisible() && await loc.isEnabled();
const gBtn = async (loc) => { if (!(await gv(loc))) return 'unavailable (count ' + (await loc.count()) + ')'; await L.click(loc); await P.waitForTimeout(400); return 'pressed'; };
const openSum = async (scope, text) => { const loc = scope.locator('summary'); const n = await loc.count(); for (let i = 0; i < n; i++) { const s = loc.nth(i); if (((await s.textContent()) ?? '').trim() === text && await s.isVisible()) { if (!(await s.evaluate(e => e.parentElement.open))) { await L.click(s); await P.waitForTimeout(300); } return true; } } return false; };
const toggle = async (label, want) => { const b = P.locator(`button[aria-label="${label}"]`); if ((await b.count()) !== 1 || !(await b.isVisible())) return 'toggle unavailable'; const open = (await b.getAttribute('aria-expanded')) === 'true'; if (open !== want) { await L.click(b); await P.waitForTimeout(450); } return (await b.getAttribute('aria-expanded')) === 'true' ? 'open' : 'closed'; };
const closeAll = async () => { for (const l of PANELS) { const b = P.locator(`button[aria-label="${l}"]`); if ((await b.count()) === 1 && (await b.getAttribute('aria-expanded')) === 'true' && await b.isVisible()) { await L.click(b); await P.waitForTimeout(300); } } };
const measure = () => P.evaluate(() => {
  const a = document.querySelector('aside[id^="workspace-panel-"]'); if (!a) return null;
  const r = a.getBoundingClientRect(), c = a.querySelector('.panel-content'), cs = c ? getComputedStyle(c) : null, vw = innerWidth, vh = innerHeight;
  const ctrls = [...a.querySelectorAll('button, input, select, textarea, summary')].filter(e => e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden');
  const hclip = ctrls.filter(e => { const q = e.getBoundingClientRect(); return q.width > 0 && (q.right > r.right + 1 || q.left < r.left - 1); }).map(e => (e.getAttribute('aria-label') || e.textContent || e.tagName).trim().slice(0, 30));
  const content = c ? { ch: c.clientHeight, sh: c.scrollHeight, cw: c.clientWidth, sw: c.scrollWidth, oy: cs.overflowY } : null;
  const inViewport = r.left >= -1 && r.top >= -1 && r.right <= vw + 1 && r.bottom <= vh + 1;
  const vScroll = !content || content.sh <= content.ch + 1 || ['auto', 'scroll'].includes(content.oy);
  const hOk = !content || content.sw <= content.cw + 1;
  return { label: a.getAttribute('aria-label'), rect: [r.left, r.top, r.right, r.bottom].map(Math.round), inViewport, content, controls: ctrls.length, hclip: hclip.slice(0, 4), hclipCount: hclip.length, close: !!a.querySelector('.panel-header button'), reachable: inViewport && vScroll && hOk && hclip.length === 0 };
});
const layout = () => P.evaluate(() => { const vis = (sel) => { const e = document.querySelector(sel); return !!e && getComputedStyle(e).display !== 'none' && e.getClientRects().length > 0; }; return { vp: [innerWidth, innerHeight], handoff: vis('.selection-handoff') ? document.querySelector('.selection-handoff').textContent.trim() : null, inspector: vis('.inspector'), boardInfo: vis('.board-information'), readouts: [...document.querySelectorAll('.terminal-readouts span')].map(s => getComputedStyle(s).display === 'none' ? '-' : s.innerText.replace(/\s+/g, ' ')), readoutsBox: vis('.terminal-readouts'), tools: [...document.querySelectorAll('.tool-group[aria-label="Editor tools"] button')].map(b => b.innerText.replace(/\s+/g, ' ').trim()), kbd: [...document.querySelectorAll('.tool-group kbd')].map(k => getComputedStyle(k).display).join(','), docScroll: [document.documentElement.scrollWidth, document.documentElement.clientWidth] }; });
const pre = await P.evaluate(() => document.querySelector('header small')?.textContent);
if (pre !== 'BOARD EDITOR') return { aborted: 'precondition', pre };

L.startMission('M21-01');

const c1 = { sizes: [] };
await L.step('Recorded setup: Board panel > Board files > "Load browser save" (the campaign board) and select a building from Structures > On board. Then at 1440×900, 1200×800, 1024×720, 900×700, 768×600 and 1024×480 open each panel in turn (Board, Structures, Objects, Camera, Mechanics, Library, Battle, Field guide) and measure it against the viewport', 'At every size, every panel\'s controls stay reachable without clipping', async () => {
  await toggle('Toggle Board panel', true);
  c1.files = await openSum(P.locator('aside[id^="workspace-panel-"]'), 'Board files');
  c1.load = await gBtn(P.locator('aside[id^="workspace-panel-"] button', { hasText: /^Load browser save$/ })); await P.waitForTimeout(900);
  c1.board = await P.evaluate(() => { const b = JSON.parse(localStorage.getItem('nexus.board.draft.v1')); return b.name + ' ' + b.width + 'x' + b.depth + ' s' + b.structures.length + ' m' + b.markers.length; });
  await toggle('Toggle Structures panel', true);
  const onBoard = P.locator('aside[id^="workspace-panel-"] button').filter({ hasText: /^On board/ });
  c1.onBoard = (await onBoard.count()) >= 1 ? await gBtn(onBoard.first()) : 'no On board tab';
  const items = P.locator('aside[id^="workspace-panel-"] .entity-list button');
  const texts = await items.evaluateAll(b => b.map(x => x.textContent.trim()));
  const bi = texts.findIndex(t => t.startsWith('Building 02'));
  c1.select = bi >= 0 ? await gBtn(items.nth(bi)) : 'no Building 02 row';
  c1.selected = await P.evaluate(() => document.querySelector('.inspector h2, .inspector .panel-header h2')?.textContent ?? null);
  await closeAll();
  for (const [w, hgt] of SIZES) {
    await P.setViewportSize({ width: w, height: hgt }); await P.waitForTimeout(700);
    const row = { size: w + '×' + hgt, panels: [] };
    for (const l of PANELS) { const st = await toggle(l, true); await P.waitForTimeout(200); const m = await measure(); row.panels.push({ panel: l.replace('Toggle ', ''), state: st, ...(m ? { reachable: m.reachable, inViewport: m.inViewport, rect: m.rect, content: m.content, hclip: m.hclipCount ? m.hclip : undefined, controls: m.controls } : { missing: true }) }); await toggle(l, false); }
    row.layout = await layout();
    c1.sizes.push(row);
  }
  await P.setViewportSize({ width: 1440, height: 900 }); await P.waitForTimeout(700);
});
c1.summary = c1.sizes.map(r => `${r.size}: ${r.panels.filter(p => p.reachable).length}/${r.panels.length} reachable` + (r.panels.some(p => !p.reachable) ? ' (not: ' + r.panels.filter(p => !p.reachable).map(p => p.panel + ' ' + JSON.stringify({ inViewport: p.inViewport, rect: p.rect, content: p.content, hclip: p.hclip })).join('; ') + ')' : ''));
L.observe(`Setup: Board files opened ${c1.files}; Load browser save ${c1.load} -> ${c1.board}; On board ${c1.onBoard}; select Building 02 ${c1.select} (inspector "${c1.selected}"). Per size: ${c1.summary.join(' | ')}.`);

const c2 = {};
await L.step('With the building selected and the Structures panel open, set 1101×800 then 1100×800 and read the layout; press "Edit selection"; then with no panel open set 901×700 then 900×700 and read the layout; open "Board info"', '"Edit selection" shows at 1100 px or less, and "Board info" at 900 px or less; readouts collapse as designed', async () => {
  await toggle('Toggle Structures panel', true);
  await P.setViewportSize({ width: 1101, height: 800 }); await P.waitForTimeout(600); c2.w1101 = await layout();
  await P.setViewportSize({ width: 1100, height: 800 }); await P.waitForTimeout(600); c2.w1100 = await layout();
  c2.handoff = await gBtn(P.locator('button.selection-handoff')); await P.waitForTimeout(500);
  c2.afterHandoff = { panel: await P.evaluate(() => document.querySelector('aside[id^="workspace-panel-"]')?.getAttribute('aria-label') ?? null), focus: await P.evaluate(() => { const e = document.activeElement; return e ? e.tagName + ':' + (e.getAttribute('aria-label') || e.textContent.trim().slice(0, 30)) : null; }), inspector: (await layout()).inspector };
  await closeAll();
  await P.setViewportSize({ width: 901, height: 700 }); await P.waitForTimeout(600); c2.w901 = await layout();
  await P.setViewportSize({ width: 900, height: 700 }); await P.waitForTimeout(600); c2.w900 = await layout();
  c2.infoOpen = await openSum(P.locator('details.board-information').locator('xpath=..'), 'Board info');
  c2.info = await P.evaluate(() => { const d = document.querySelector('details.board-information'); return d ? { open: d.open, rows: [...d.querySelectorAll('dl > div')].map(x => x.innerText.replace(/\s+/g, ' ')) } : null; });
  await P.setViewportSize({ width: 1440, height: 900 }); await P.waitForTimeout(700);
});
L.observe(`1101×800 ${JSON.stringify(c2.w1101)}. 1100×800 ${JSON.stringify(c2.w1100)}. Edit selection ${c2.handoff}: ${JSON.stringify(c2.afterHandoff)}. 901×700 ${JSON.stringify(c2.w901)}. 900×700 ${JSON.stringify(c2.w900)}. Board info opened ${c2.infoOpen}: ${JSON.stringify(c2.info)}.`);

const c3 = {};
await L.step('Read the Editor tools labels at 1440, 1201, 1200 and 900 px; at 1440×900 with no panel read the board cells under two fixed pixels, run a resize cycle (1200×800 and back), zoom in with the mouse wheel, read again, run the resize cycle again and read again', 'Record that mode button names change at 1200 px or less, and whether a viewport resize resets camera zoom and pan (observations)', async () => {
  c3.tools = {};
  for (const [w, hgt] of [[1440, 900], [1201, 800], [1200, 800], [900, 700]]) { await P.setViewportSize({ width: w, height: hgt }); await P.waitForTimeout(500); const l = await layout(); c3.tools[w] = { tools: l.tools, kbd: l.kbd }; }
  await P.setViewportSize({ width: 1440, height: 900 }); await P.waitForTimeout(800); await closeAll();
  const readCell = async () => { const t = await P.evaluate(() => document.querySelector('.coordinates')?.textContent ?? ''); const m = t.match(/X\s*(\d+)\s*Y\s*(\d+)/); return m ? m[1] + ',' + m[2] : t.trim().slice(0, 12); };
  const cv = P.locator('.board-canvas canvas'); const box = (await cv.count()) >= 1 ? await cv.first().boundingBox() : null;
  if (!box) { c3.skipped = 'no board canvas box'; return; }
  const pts = [[box.x + box.width / 2, box.y + box.height / 2], [box.x + box.width / 2 + 160, box.y + box.height / 2 + 40]];
  const cells = async () => { const res = []; for (const [x, y] of pts) { await P.mouse.move(x, y, { steps: 3 }); await P.waitForTimeout(150); res.push(await readCell()); } await P.mouse.move(box.x + 5, 5); return res.join(' / '); };
  const cycle = async () => { await P.setViewportSize({ width: 1200, height: 800 }); await P.waitForTimeout(800); await P.setViewportSize({ width: 1440, height: 900 }); await P.waitForTimeout(1500); };
  c3.camera = await P.evaluate(() => (document.querySelector('[aria-label="Board readouts"]')?.textContent ?? '').match(/CAMERA\s*(\w+)/)?.[1] ?? null);
  c3.a0 = await cells(); await cycle(); c3.a0b = await cells();
  await P.mouse.move(pts[0][0], pts[0][1], { steps: 3 }); for (let i = 0; i < 4; i++) { await P.mouse.wheel(0, -300); await P.waitForTimeout(150); } await P.waitForTimeout(1500);
  c3.a1 = await cells(); await cycle(); c3.a2 = await cells();
  c3.verdict = c3.a2 === c3.a1 ? 'zoom kept across resize' : c3.a2 === c3.a0b ? 'zoom reset by resize' : 'different from both';
});
L.observe(`Editor tools ${JSON.stringify(c3.tools)}. Camera ${c3.camera}. Cells under two fixed pixels: baseline ${c3.a0}; after a resize cycle ${c3.a0b}; after wheel zoom ${c3.a1}; after another resize cycle ${c3.a2} -> ${c3.verdict}${c3.skipped ? ' SKIPPED: ' + c3.skipped : ''}.`);

out.c1 = c1; out.c2 = c2; out.c3 = c3;
out.diagnostics = L.active.errors;
out.interactions = L.active.interactions.map(x => ({ n: x.number, error: x.error ?? null }));
return out;
