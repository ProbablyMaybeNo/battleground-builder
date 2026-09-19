const L = ctx.live, P = ctx.live.page, h = ctx.h;
const coords = await import('file:///C:/Users/Admin/AppData/Local/Temp/claude/D--AI-Workstation-Battleground-builder/bd5dba6d-d379-4b65-8283-39bd457c75c8/scratchpad/coords.mjs');
const out = { steps: [] };
const btn = (name) => P.getByRole('button', { name, exact: true });

L.finishMission('BLOCKED', 'Harness failure, not an app defect: the camera was on ISO rather than top down, so one of my three fixed calibration sample points (980,300) fell outside the isometric board diamond and read "X — Y —". Calibration therefore returned null, every computed screen point was null, and the marquee drag, both Shift-clicks and the empty-board click acted on nothing - all reported "no selection" because nothing happened, not because the app failed. Only Ctrl+A, which needs no coordinates, did anything real. My selection-count regex was also wrong, scraping the panel id to produce "522" where the inspector plainly reads "22 objects selected". Re-run appended as M07-09, which forces top down, verifies calibration before use, and reads the count from the "N objects selected" phrase.');
out.finished = 'M07-02 BLOCKED';

L.addMission('B07', {
  id: 'M07-09',
  name: 'Marquee and multi-select (corrected run)',
  precondition: 'Top-down camera forced and calibration verified; re-run of M07-02, whose coordinate mapping failed in the isometric view.',
  checks: [
    'A marquee drag selects the structures and markers inside it, never elements, with the "n selected" counter',
    'Shift+click toggles an object, and Shift+drag adds to the selection with the ADD counter',
    'Ctrl+A selects every structure and marker and shows the "N selected" inspector',
  ],
});

L.startMission('M07-09');

const selection = () => P.evaluate(() => {
  const insp = document.querySelector('.inspector');
  const text = insp ? (insp.textContent || '').replace(/\s+/g, ' ').trim() : '';
  const m = text.match(/(\d+)\s+objects selected/);
  const single = text.match(/Structure([A-Za-z0-9 \/]+?)TYPE/);
  return {
    inspector: insp ? 'open' : 'none',
    count: m ? Number(m[1]) : (insp ? 1 : 0),
    single: m ? null : (single ? single[1].trim() : null),
    marquee: document.querySelector('[aria-label="Selection box"]')?.textContent?.replace(/\s+/g, ' ').trim() ?? null,
    badge: document.querySelector('.mode-badge')?.textContent?.trim() ?? null,
  };
});
const board = () => P.evaluate(() => {
  const b = JSON.parse(localStorage.getItem('nexus.board.draft.v1'));
  return { structures: b.structures.length, markers: b.markers.length, elements: b.elements.length };
});
const note = (label, shot, s, extra) => out.steps.push(Object.assign({ label, shot, selection: s }, extra || {}));

let r = await L.step('Force the top-down camera and clear any selection', 'The board is seen from above with nothing selected', async p => {
  await h.ensurePanel('Camera panel');
  await L.click(btn('Top down'));
  await p.waitForTimeout(500);
  await L.click(btn('Reset camera'));
  await p.waitForTimeout(500);
  await h.ensurePanelClosed('Camera panel');
  await p.waitForTimeout(300);
  await p.keyboard.press('Escape');
  await p.waitForTimeout(300);
});
let s = await selection();
let view = await P.evaluate(() => document.querySelector('[aria-label="Board readouts"]')?.textContent ?? null);
L.observe('Camera forced: readouts "' + view + '"; selection ' + s.inspector + ', badge "' + s.badge + '".');
note('Top-down camera', r.screenshot, s, { view });

// Calibrate only after confirming the view, and verify before trusting it.
const cal = await coords.calibrate(P);
const check = cal ? await coords.verify(P, cal, 18, 18) : null;
out.calibration = check;
const b0 = await board();
out.board = b0;

const region = { x0: 3, y0: 2, x1: 22, y1: 13 };
const contained = await P.evaluate((box) => {
  const b = JSON.parse(localStorage.getItem('nexus.board.draft.v1'));
  return b.structures.filter(s => s.x >= box.x0 && s.y >= box.y0 && (s.x + s.parts[0].w) <= box.x1 && (s.y + s.parts[0].d) <= box.y1).map(s => s.name);
}, region);
out.contained = contained;

const c1 = cal ? coords.screenFor(cal, region.x0, region.y0) : null;
const c2 = cal ? coords.screenFor(cal, region.x1, region.y1) : null;

r = await L.step('Drag a marquee across several structures', 'The selection box appears with its counter', async p => {
  if (!c1 || !c2) return;
  await p.mouse.move(c1.sx, c1.sy, { steps: 10 });
  await p.mouse.down();
  await p.mouse.move(c2.sx, c2.sy, { steps: 18 });
  await p.waitForTimeout(450);
});
s = await selection();
L.observe('Mid-marquee (calibration verified: ' + (check && check.ok) + '): selection box reads "' + s.marquee + '"; badge "' + s.badge + '".');
note('Marquee in progress', r.screenshot, s);

r = await L.step('Release the marquee', 'The enclosed objects become the selection', async p => {
  await p.mouse.up();
  await p.waitForTimeout(600);
});
s = await selection();
const afterMarquee = s;
L.observe('After release: inspector ' + s.inspector + ' reporting ' + s.count + ' objects selected; stored geometry says ' + contained.length + ' structures sit fully inside the box (' + contained.join(', ') + '); board holds ' + b0.structures + ' structures, ' + b0.markers + ' markers, ' + b0.elements + ' elements.');
note('Marquee released', r.screenshot, s, { contained });

const firstName = contained[0] ?? null;
const centreOf = async (name) => {
  const t = await P.evaluate((n) => {
    const b = JSON.parse(localStorage.getItem('nexus.board.draft.v1'));
    const s2 = b.structures.find(x => x.name === n);
    return s2 ? { x: Math.floor(s2.x + s2.parts[0].w / 2), y: Math.floor(s2.y + s2.parts[0].d / 2) } : null;
  }, name);
  return t && cal ? coords.screenFor(cal, t.x, t.y) : null;
};

r = await L.step('Shift-click one selected structure to remove it', 'The selection count drops by one', async p => {
  const pt = firstName ? await centreOf(firstName) : null;
  if (!pt) return;
  await p.keyboard.down('Shift');
  await p.mouse.move(pt.sx, pt.sy, { steps: 10 });
  await p.mouse.click(pt.sx, pt.sy);
  await p.keyboard.up('Shift');
  await p.waitForTimeout(600);
});
s = await selection();
L.observe('Shift-clicked "' + firstName + '": now ' + s.count + ' selected (was ' + afterMarquee.count + '); inspector ' + s.inspector + (s.single ? ' showing "' + s.single + '"' : '') + '.');
note('Shift-click removes', r.screenshot, s);

r = await L.step('Shift-click the same structure again to add it back', 'The selection count returns', async p => {
  const pt = firstName ? await centreOf(firstName) : null;
  if (!pt) return;
  await p.keyboard.down('Shift');
  await p.mouse.move(pt.sx, pt.sy, { steps: 10 });
  await p.mouse.click(pt.sx, pt.sy);
  await p.keyboard.up('Shift');
  await p.waitForTimeout(600);
});
s = await selection();
L.observe('Shift-clicked it again: now ' + s.count + ' selected; inspector ' + s.inspector + '.');
note('Shift-click restores', r.screenshot, s);

r = await L.step('Press Ctrl+A to select everything', 'Every structure and marker is selected', async p => {
  await p.keyboard.press('Control+a');
  await p.waitForTimeout(700);
});
s = await selection();
const b1 = await board();
L.observe('After Ctrl+A: inspector reports ' + s.count + ' objects selected; board holds ' + b1.structures + ' structures plus ' + b1.markers + ' markers (' + (b1.structures + b1.markers) + ' selectable) and ' + b1.elements + ' attached elements, which are excluded.');
note('Select all', r.screenshot, s, { board: b1, selectable: b1.structures + b1.markers });

r = await L.step('Press Escape to clear the selection', 'Nothing remains selected', async p => {
  await p.keyboard.press('Escape');
  await p.waitForTimeout(500);
});
s = await selection();
L.observe('After Escape: inspector ' + s.inspector + ', count ' + s.count + ', badge "' + s.badge + '".');
note('Clear selection', r.screenshot, s);

out.final = s;
out.diagnostics = L.active.errors;
return out;
