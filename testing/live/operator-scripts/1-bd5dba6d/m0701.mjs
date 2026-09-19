ctx.live.startMission('M07-01');
const L = ctx.live, P = ctx.live.page, h = ctx.h;
const coords = await import('file:///C:/Users/Admin/AppData/Local/Temp/claude/D--AI-Workstation-Battleground-builder/bd5dba6d-d379-4b65-8283-39bd457c75c8/scratchpad/coords.mjs');
const out = { steps: [] };
const btn = (name) => P.getByRole('button', { name, exact: true });

const state = () => P.evaluate(() => {
  const insp = document.querySelector('.inspector');
  const aside = document.querySelector('aside[id^="workspace-panel-"]');
  return {
    inspector: insp ? 'open' : 'none',
    inspectorName: insp ? (insp.querySelector('input')?.value ?? null) : null,
    inspectorSummary: insp ? (insp.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 90) : null,
    panel: aside ? aside.getAttribute('aria-label') : null,
    badge: document.querySelector('.mode-badge')?.textContent?.trim() ?? null,
    hoverLabel: [...document.querySelectorAll('div,span')].map(n => (n.textContent || '').replace(/\s+/g, ' ').trim()).find(t => /\d+ × \d+″ · \d/.test(t) && t.length < 60) ?? null,
    notice: document.querySelector('.status-notice')?.textContent ?? null,
  };
});
const targets = () => P.evaluate(() => {
  const b = JSON.parse(localStorage.getItem('nexus.board.draft.v1'));
  const pick = (name) => { const s = b.structures.find(x => x.name === name); return s ? { name: s.name, x: s.x, y: s.y, w: s.parts[0].w, d: s.parts[0].d } : null; };
  const cells = new Set();
  for (const s of b.structures) for (const part of s.parts || []) {
    for (let x = Math.floor(s.x + part.x); x < Math.ceil(s.x + part.x + part.w); x++)
      for (let y = Math.floor(s.y + part.y); y < Math.ceil(s.y + part.y + part.d); y++) cells.add(x + ',' + y);
  }
  let empty = null;
  for (let x = 1; x < b.width - 1 && !empty; x++) for (let y = 1; y < b.depth - 1 && !empty; y++) {
    let ok = true;
    for (let dx = -1; dx <= 1 && ok; dx++) for (let dy = -1; dy <= 1 && ok; dy++) if (cells.has((x + dx) + ',' + (y + dy))) ok = false;
    if (ok) empty = { x, y };
  }
  return { building08: pick('Building 08'), barrier02: pick('Barrier 02'), empty, total: b.structures.length };
});
const note = (label, shot, s, extra) => out.steps.push(Object.assign({ label, shot, state: s }, extra || {}));

const t = await targets();
out.targets = t;
const cal = await coords.calibrate(P);
out.calibration = cal ? await coords.verify(P, cal, 18, 18) : null;
const centre = (s) => cal && s ? coords.screenFor(cal, Math.floor(s.x + s.w / 2), Math.floor(s.y + s.d / 2)) : null;

let r = await L.step('Click a structure on the board', 'The structure inspector opens for that structure', async p => {
  const pt = centre(t.building08);
  if (!pt) return;
  await L.click(p.locator('body'), { position: { x: 1, y: 1 } }).catch(() => {});
  await p.mouse.move(pt.sx, pt.sy, { steps: 10 });
  await p.mouse.click(pt.sx, pt.sy);
  await p.waitForTimeout(400);
});
let s = await state();
L.observe('Clicked Building 08 at board cell centre: inspector ' + s.inspector + ', name field "' + s.inspectorName + '", badge "' + s.badge + '", summary "' + s.inspectorSummary + '".');
note('Click structure on board', r.screenshot, s);

r = await L.step('Hover a different structure to read its label', 'The hover label reports the structure name and size', async p => {
  const pt = centre(t.barrier02);
  if (!pt) return;
  await p.mouse.move(pt.sx, pt.sy, { steps: 12 });
  await p.waitForTimeout(600);
});
s = await state();
L.observe('Hovering Barrier 02: hover label "' + s.hoverLabel + '"; inspector still ' + s.inspector + ' showing "' + s.inspectorName + '".');
note('Hover label', r.screenshot, s);

r = await L.step('Select a different structure from the Structures On board list', 'The list selects it and the panel stays open', async p => {
  await h.ensurePanel('Structures panel');
  const onBoard = p.locator('aside[id^="workspace-panel-"] button').filter({ hasText: 'On board' }).first();
  if (await onBoard.count()) { await L.click(onBoard); await p.waitForTimeout(350); }
  const row = p.locator('aside[id^="workspace-panel-"] button').filter({ hasText: 'Barrier 02' }).first();
  const pf = await h.probe(row);
  if (pf.count === 1 && pf.visible) { await L.click(row); await p.waitForTimeout(450); }
});
s = await state();
L.observe('Selected Barrier 02 from the On board list: inspector ' + s.inspector + ' showing "' + s.inspectorName + '"; panel "' + s.panel + '" is still open; badge "' + s.badge + '".');
note('Select from list', r.screenshot, s);

r = await L.step('Switch to Build mode and click an existing structure', 'The editor returns to Select mode with that structure selected', async p => {
  await L.click(btn('Build B'));
  await p.waitForTimeout(350);
  const pt = centre(t.building08);
  if (!pt) return;
  await p.mouse.move(pt.sx, pt.sy, { steps: 10 });
  await p.mouse.click(pt.sx, pt.sy);
  await p.waitForTimeout(450);
});
s = await state();
L.observe('Clicked a structure while in Build mode: badge is now "' + s.badge + '", inspector ' + s.inspector + ' showing "' + s.inspectorName + '".');
note('Build-mode click selects', r.screenshot, s);

r = await L.step('Click empty board space', 'The selection clears and the inspector closes', async p => {
  const pt = cal && t.empty ? coords.screenFor(cal, t.empty.x, t.empty.y) : null;
  if (!pt) return;
  await p.mouse.move(pt.sx, pt.sy, { steps: 12 });
  await p.mouse.click(pt.sx, pt.sy);
  await p.waitForTimeout(450);
});
s = await state();
L.observe('Clicked empty board at cell ' + JSON.stringify(t.empty) + ': inspector ' + s.inspector + ', badge "' + s.badge + '".');
note('Click empty deselects', r.screenshot, s);

r = await L.step('Reselect a structure and close the inspector with its close button', 'Close Structure deselects and closes the inspector', async p => {
  const pt = centre(t.building08);
  if (!pt) return;
  await p.mouse.move(pt.sx, pt.sy, { steps: 10 });
  await p.mouse.click(pt.sx, pt.sy);
  await p.waitForTimeout(400);
  const close = p.getByRole('button', { name: 'Close Structure', exact: true });
  const pf = await h.probe(close);
  if (pf.count === 1 && pf.visible) { await L.click(close); await p.waitForTimeout(450); }
});
s = await state();
L.observe('After pressing Close Structure: inspector ' + s.inspector + ', badge "' + s.badge + '", notice "' + s.notice + '".');
note('Close inspector', r.screenshot, s);

out.final = await state();
out.diagnostics = L.active.errors;
return out;
