// Continuation of M07-10. Step 1 (camera set to TOP) is already recorded.
// The driver cached the old coords.mjs, so import with a cache-busting query.
const L = ctx.live, P = ctx.live.page, h = ctx.h;
const coords = await import('file:///C:/Users/Admin/AppData/Local/Temp/claude/D--AI-Workstation-Battleground-builder/bd5dba6d-d379-4b65-8283-39bd457c75c8/scratchpad/coords2.mjs');
const out = { steps: [] };
const btn = (name) => P.getByRole('button', { name, exact: true });
const camera = () => P.evaluate(() => (document.querySelector('[aria-label="Board readouts"]')?.textContent ?? '').match(/CAMERA\s+(\w+)/)?.[1] ?? null);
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

// Confirm the view is still TOP before trusting any coordinate work.
const camBefore = await camera();
out.cameraBefore = camBefore;
if (camBefore !== 'TOP') {
  await h.ensurePanel('Camera panel');
  const top = btn('Top down');
  if ((await top.getAttribute('aria-pressed')) !== 'true') { await L.click(top); await P.waitForTimeout(600); }
  await h.ensurePanelClosed('Camera panel');
  await P.waitForTimeout(300);
}
const { cal, check } = await coords.calibrateVerified(P, [[8,8],[18,18],[26,26]], 1);
out.calibration = check;
out.cameraAtCalibration = await camera();

// Refuse to run steps that cannot be evidenced: a failed mapping would make every
// click a silent no-op, which is exactly what voided the two previous attempts.
if (!cal) {
  out.aborted = 'calibration could not be verified; no further steps were run';
  return out;
}

const b0 = await board();
out.board = b0;
const region = { x0: 3, y0: 2, x1: 22, y1: 13 };
const contained = await P.evaluate((box) => {
  const b = JSON.parse(localStorage.getItem('nexus.board.draft.v1'));
  return b.structures.filter(x => x.x >= box.x0 && x.y >= box.y0 && (x.x + x.parts[0].w) <= box.x1 && (x.y + x.parts[0].d) <= box.y1).map(x => x.name);
}, region);
out.contained = contained;
const c1 = coords.screenFor(cal, region.x0, region.y0);
const c2 = coords.screenFor(cal, region.x1, region.y1);
out.corners = { c1, c2 };

let r = await L.step('Drag a marquee across several structures', 'The selection box appears with its counter', async p => {
  await p.mouse.move(c1.sx, c1.sy, { steps: 10 });
  await p.mouse.down();
  await p.mouse.move(c2.sx, c2.sy, { steps: 18 });
  await p.waitForTimeout(500);
});
let s = await selection();
L.observe('Calibration verified on cell 18,18 (' + JSON.stringify(check.got) + ') with the camera on ' + out.cameraAtCalibration + '. Mid-marquee from screen ' + JSON.stringify(c1) + ' to ' + JSON.stringify(c2) + ': selection box reads "' + s.marquee + '".');
note('Marquee in progress', r.screenshot, s);

r = await L.step('Release the marquee', 'The enclosed objects become the selection', async p => {
  await p.mouse.up();
  await p.waitForTimeout(600);
});
s = await selection();
const afterMarquee = s;
L.observe('After release: inspector ' + s.inspector + ' reporting ' + s.count + ' objects selected; stored geometry says ' + contained.length + ' structures sit fully inside the marquee box (' + contained.join(', ') + '); the board holds ' + b0.structures + ' structures, ' + b0.markers + ' markers and ' + b0.elements + ' attached elements.');
note('Marquee released', r.screenshot, s, { contained });

const centreOf = async (name) => {
  const t = await P.evaluate((n) => {
    const b = JSON.parse(localStorage.getItem('nexus.board.draft.v1'));
    const s2 = b.structures.find(x => x.name === n);
    return s2 ? { x: Math.floor(s2.x + s2.parts[0].w / 2), y: Math.floor(s2.y + s2.parts[0].d / 2) } : null;
  }, name);
  return t ? coords.screenFor(cal, t.x, t.y) : null;
};
const firstName = contained[0] ?? null;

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
L.observe('Shift-clicked "' + firstName + '": now ' + s.count + ' selected (was ' + afterMarquee.count + ')' + (s.single ? ', inspector showing "' + s.single + '"' : '') + '.');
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
L.observe('Shift-clicked it again: now ' + s.count + ' selected.');
note('Shift-click restores', r.screenshot, s);

r = await L.step('Press Ctrl+A to select everything', 'Every structure and marker is selected', async p => {
  await p.keyboard.press('Control+a');
  await p.waitForTimeout(700);
});
s = await selection();
const b1 = await board();
L.observe('After Ctrl+A: inspector reports ' + s.count + ' objects selected; the board holds ' + b1.structures + ' structures plus ' + b1.markers + ' markers, so ' + (b1.structures + b1.markers) + ' selectable objects, with ' + b1.elements + ' attached elements excluded.');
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
