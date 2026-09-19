ctx.live.startMission('M07-04');
const L = ctx.live, P = ctx.live.page, h = ctx.h;
const coords = await import('file:///C:/Users/Admin/AppData/Local/Temp/claude/D--AI-Workstation-Battleground-builder/bd5dba6d-d379-4b65-8283-39bd457c75c8/scratchpad/coords2.mjs');
const out = { steps: [], resizes: [] };

const shapeOf = (name) => P.evaluate((n) => {
  const b = JSON.parse(localStorage.getItem('nexus.board.draft.v1'));
  const s = b.structures.find(x => x.name === n);
  return s ? { name: s.name, type: s.type, x: s.x, y: s.y, w: s.parts[0].w, d: s.parts[0].d, height: s.height, floors: s.floors } : null;
}, name);
const ui = () => P.evaluate(() => ({
  notice: document.querySelector('.status-notice')?.textContent ?? null,
  inspector: document.querySelector('.inspector') ? 'open' : 'none',
  fields: [...document.querySelectorAll('.inspector input')].map(i => (i.getAttribute('aria-label') || '') + '=' + i.value).filter(t => /Footprint|Position|Height|Total floors|Woods/.test(t)),
  typeSelect: [...document.querySelectorAll('.inspector select')].map(s => (s.getAttribute('aria-label') || 'select') + '=' + s.value),
}));
const setField = async (label, value) => {
  const f = P.getByLabel(label);
  const pf = await h.probe(f);
  if (pf.count !== 1 || !pf.visible) return { label, applied: false, reason: 'field not available' };
  await L.click(f);
  await f.fill(String(value));
  await P.keyboard.press('Enter');
  await P.waitForTimeout(450);
  return { label, applied: true, typed: value };
};
const openDimensions = async () => {
  const open = await P.evaluate(() => {
    const d = [...document.querySelectorAll('.inspector details')].find(x => /Dimensions/.test(x.querySelector('summary')?.textContent || ''));
    return d ? d.open : null;
  });
  if (open === false) {
    await L.click(P.locator('.inspector summary').filter({ hasText: 'Dimensions' }).first());
    await P.waitForTimeout(350);
  }
};
const note = (label, shot, extra) => out.steps.push(Object.assign({ label, shot }, extra || {}));

const { cal, check } = await coords.calibrateVerified(P, [[8, 8], [18, 18], [26, 26]], 1);
out.calibration = check;
if (!cal) { out.aborted = 'calibration not verified; no steps run'; return out; }

// Building 03 is small and isolated after M07-03, so resizing it is safe.
const subject = 'Building 03';
let before = await shapeOf(subject);
out.subject = before;

let r = await L.step('Select the test structure and open Dimensions and appearance', 'The inspector shows the footprint fields', async p => {
  await p.keyboard.press('Escape');
  await p.waitForTimeout(250);
  const pt = coords.screenFor(cal, Math.floor(before.x + before.w / 2), Math.floor(before.y + before.d / 2));
  await p.mouse.move(pt.sx, pt.sy, { steps: 10 });
  await p.mouse.click(pt.sx, pt.sy);
  await p.waitForTimeout(400);
  await openDimensions();
});
let u = await ui();
L.observe('Selected ' + subject + ' at x ' + before.x + ', y ' + before.y + ' sized ' + before.w + ' x ' + before.d + ': inspector ' + u.inspector + ' with fields ' + JSON.stringify(u.fields) + ' and type select ' + JSON.stringify(u.typeSelect) + '.');
note('Inspector open', r.screenshot, { shape: before, ui: u });

r = await L.step('Widen the footprint to 6 inches', 'The stored footprint width changes to 6', async p => {
  out.resizes.push(await setField('Footprint width', 6));
});
let after = await shapeOf(subject);
u = await ui();
out.resizes[out.resizes.length - 1].result = after;
L.observe('Typed Footprint width 6: stored footprint is now ' + after.w + ' x ' + after.d + ' at x ' + after.x + ', y ' + after.y + '; notice "' + u.notice + '".');
note('Widen footprint', r.screenshot, { shape: after, ui: u });

r = await L.step('Deepen the footprint to 4 inches', 'The stored footprint depth changes to 4', async p => {
  out.resizes.push(await setField('Footprint depth', 4));
});
after = await shapeOf(subject);
u = await ui();
out.resizes[out.resizes.length - 1].result = after;
L.observe('Typed Footprint depth 4: stored footprint is now ' + after.w + ' x ' + after.d + '; notice "' + u.notice + '".');
note('Deepen footprint', r.screenshot, { shape: after, ui: u });

const beforeOversize = await shapeOf(subject);
r = await L.step('Try a footprint far larger than the remaining board space', 'The oversize value is refused or clamped without leaving the board', async p => {
  out.resizes.push(await setField('Footprint width', 200));
});
after = await shapeOf(subject);
u = await ui();
out.resizes[out.resizes.length - 1].result = after;
const withinBoard = await P.evaluate((n) => {
  const b = JSON.parse(localStorage.getItem('nexus.board.draft.v1'));
  const s = b.structures.find(x => x.name === n);
  return s ? (s.x + s.parts[0].w) <= b.width && (s.y + s.parts[0].d) <= b.depth : null;
}, subject);
L.observe('Typed Footprint width 200 (board is 36 wide, structure at x ' + beforeOversize.x + '): stored footprint is now ' + after.w + ' x ' + after.d + ' at x ' + after.x + '; still inside the board: ' + withinBoard + '; notice "' + u.notice + '".');
note('Oversize footprint', r.screenshot, { shape: after, ui: u, withinBoard });

const beforeType = await shapeOf(subject);
r = await L.step('Change the structure type to Ruins', 'The type changes and the default height follows', async p => {
  const sel = P.locator('.inspector select').first();
  const pf = await h.probe(sel);
  if (pf.count === 1 && pf.visible) {
    await sel.selectOption({ label: 'Ruins' });
    await p.waitForTimeout(600);
  }
});
after = await shapeOf(subject);
u = await ui();
L.observe('Changed type: ' + beforeType.type + ' (height ' + beforeType.height + ') is now ' + after.type + ' (height ' + after.height + '), footprint ' + after.w + ' x ' + after.d + '; notice "' + u.notice + '".');
note('Change type', r.screenshot, { shape: after, ui: u });

r = await L.step('Undo the type change', 'The structure returns to its previous type', async p => {
  await L.click(p.getByRole('button', { name: 'Undo', exact: true }));
  await p.waitForTimeout(600);
});
after = await shapeOf(subject);
u = await ui();
L.observe('After undo: type ' + after.type + ', height ' + after.height + ', footprint ' + after.w + ' x ' + after.d + '; notice "' + u.notice + '".');
note('Undo type change', r.screenshot, { shape: after, ui: u });

out.final = await shapeOf(subject);
out.diagnostics = L.active.errors;
return out;
