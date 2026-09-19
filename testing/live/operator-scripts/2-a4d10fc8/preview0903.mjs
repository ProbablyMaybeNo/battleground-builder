// M09-03 pre-flight, part 2. Read-only: re-runs the tight bracket test with the
// stored local mapping, then the non-committal Window preview at every target.
const L = ctx.live, P = ctx.live.page, h = ctx.h;
if (L.active) return { aborted: 'mission active: ' + L.active.id };
const v = ctx.vars.m0903;
if (!v || !v.local) return { aborted: 'no local mapping stored', have: v ? Object.keys(v) : null };
const out = { local: v.local };
const readCell = async () => {
  const text = await P.evaluate(() => document.querySelector('.coordinates')?.textContent ?? '');
  const m = text.match(/X\s*(\d+)\s*Y\s*(\d+)/);
  return m ? [Number(m[1]), Number(m[2])] : null;
};
const { xline, columns: [A, B] } = v.local;
const syFor = (X, Y) => { const ya = (Y - A.c) / A.a, yb = (Y - B.c) / B.a; return Math.round(ya + (yb - ya) * (X - A.X) / (B.X - A.X)); };
const at = (X, Y) => ({ sx: Math.round((X - xline.c) / xline.a), sy: syFor(X, Y) });
const { wx, wy } = v, rowY = wy + 0.1;
out.pxPerInch = { x: +(1 / xline.a).toFixed(3), yA: +(1 / A.a).toFixed(3), yB: +(1 / B.a).toFixed(3) };
out.targets = Object.fromEntries(Object.entries(v.targets).map(([k, [X, Y]]) => [k, { board: [X, Y], screen: at(X, Y) }]));

out.brackets = [];
for (const n of [7, 8, 9, 10]) for (const d of [-0.15, 0.15]) {
  const pt = at(n + d, rowY);
  await P.mouse.move(pt.sx, pt.sy, { steps: 3 }); await P.waitForTimeout(120);
  const got = await readCell();
  out.brackets.push({ X: n + d, screen: pt, got, ok: !!got && got[0] === Math.floor(n + d) && got[1] === Math.floor(rowY) });
}
for (const X of [wx - 1.2, wx + 1.2]) for (const d of [-0.15, 0.15]) {
  const pt = at(X, wy + d);
  await P.mouse.move(pt.sx, pt.sy, { steps: 3 }); await P.waitForTimeout(120);
  const got = await readCell();
  out.brackets.push({ X, Y: wy + d, screen: pt, got, ok: !!got && got[1] === Math.floor(wy + d) && got[0] === Math.floor(X) });
}
out.bracketsOk = out.brackets.every(b => b.ok);
if (!out.bracketsOk) return { aborted: 'local bracket test failed', out };

const HOST = 'Building 01';
const count = () => P.evaluate(() => JSON.parse(localStorage.getItem('nexus.board.draft.v1')).elements.length);
const before = await count();
await h.ensurePanel('Structures panel'); await P.waitForTimeout(250);
const panelButton = (text) => P.locator('aside[id^="workspace-panel-"] button').filter({ hasText: text }).first();
const onBoard = panelButton('On board');
out.onBoardTab = { count: await onBoard.count(), pressed: (await onBoard.count()) ? await onBoard.getAttribute('aria-pressed') : null };
if (out.onBoardTab.count === 1 && out.onBoardTab.pressed !== 'true') { await L.click(onBoard); await P.waitForTimeout(300); }
out.hostRow = await h.probe(P.locator('aside[id^="workspace-panel-"] button').filter({ hasText: HOST }));
if (out.hostRow.count !== 1) return { aborted: 'host row not unique', out };
await L.click(panelButton(HOST)); await P.waitForTimeout(450);
const probes = {};
for (const [key, loc] of [
  ['Inside building', P.locator('.inspector button').filter({ hasText: 'Inside building' })],
  ['Select floor 1', P.locator('.inspector').getByRole('button', { name: 'Select floor 1', exact: true })],
  ['Doorway', P.locator('.inspector button').filter({ hasText: /^\+?\s*Doorway$/ })],
  ['Window', P.locator('.inspector button').filter({ hasText: /^\+?\s*Window$/ })],
  ['Attached elements', P.locator('.inspector summary').filter({ hasText: 'Attached elements' })],
]) probes[key] = await h.probe(loc);
out.probes = probes;
out.interiorPressed = await P.locator('.inspector button').filter({ hasText: 'Inside building' }).getAttribute('aria-pressed');
out.floor1Pressed = await P.locator('.inspector').getByRole('button', { name: 'Select floor 1', exact: true }).getAttribute('aria-pressed');
if (out.interiorPressed !== 'true') { await L.click(P.locator('.inspector button').filter({ hasText: 'Inside building' }).first()); await P.waitForTimeout(350); }
if (out.floor1Pressed !== 'true') { await L.click(P.locator('.inspector').getByRole('button', { name: 'Select floor 1', exact: true })); await P.waitForTimeout(300); }
await L.click(P.locator('.inspector button').filter({ hasText: /^\+?\s*Window$/ }).first()); await P.waitForTimeout(450);
out.lengthField = await h.probe(P.locator('.inspector').getByLabel('Element length'));
out.previews = {};
for (const key of ['eastSlot', 'westSlot', 'centre', 'wide']) {
  const pt = at(...v.targets[key]);
  await P.mouse.move(pt.sx, pt.sy, { steps: 8 }); await P.waitForTimeout(450);
  out.previews[key] = await P.evaluate(() => [...document.querySelectorAll('.scene-label')].map(el => (el.textContent || '').replace(/\s+/g, ' ').trim()).find(t => /CLICK TO PLACE|OUTSIDE BUILDING/.test(t)) ?? null);
}
await P.keyboard.press('Escape'); await P.waitForTimeout(500);
out.badgeAfterEscape = await P.evaluate(() => (document.querySelector('.mode-badge')?.textContent ?? '').trim());
out.elementsUnchanged = (await count()) === before;
out.ready = Object.values(probes).every(p => p.count === 1 && p.visible) && out.lengthField.count === 1
  && Object.values(out.previews).every(t => /SNAPPED TO WALL/.test(t || '')) && out.badgeAfterEscape === 'SELECT' && out.elementsUnchanged;
return out;
