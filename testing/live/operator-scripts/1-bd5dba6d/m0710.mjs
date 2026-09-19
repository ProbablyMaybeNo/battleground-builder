const L = ctx.live, P = ctx.live.page, h = ctx.h;
const coords = await import('file:///C:/Users/Admin/AppData/Local/Temp/claude/D--AI-Workstation-Battleground-builder/bd5dba6d-d379-4b65-8283-39bd457c75c8/scratchpad/coords.mjs');
const out = { steps: [] };
const btn = (name) => P.getByRole('button', { name, exact: true });
const camera = () => P.evaluate(() => (document.querySelector('[aria-label="Board readouts"]')?.textContent ?? '').match(/CAMERA\s+(\w+)/)?.[1] ?? null);

L.finishMission('BLOCKED', 'Second harness failure on this mission, again mine. The diagnostic trace shows "Top down" works (ISO to TOP, aria-pressed true) and then "Reset camera" returns the view to ISO (TOP to ISO). My step clicked Top down and then Reset camera, so it undid the view it had just set, leaving the isometric projection in which one fixed calibration sample falls outside the board diamond. Calibration returned null again and the marquee and Shift-click steps were no-ops on nothing. The app behaved correctly throughout. Re-run appended as M07-10, which asserts the CAMERA readout reads TOP, never calls Reset camera, and uses a calibration helper that searches for valid on-board samples and refuses to proceed unless the mapping is verified on a real cell.');
out.finished = 'M07-09 BLOCKED';

L.addMission('B07', {
  id: 'M07-10',
  name: 'Marquee and multi-select (second corrected run)',
  precondition: 'Camera readout asserted as TOP without using Reset camera, and calibration verified on a real board cell; re-run after two harness failures.',
  checks: [
    'A marquee drag selects the structures and markers inside it, never elements, with the "n selected" counter',
    'Shift+click toggles an object, and Shift+drag adds to the selection with the ADD counter',
    'Ctrl+A selects every structure and marker and shows the "N selected" inspector',
  ],
});

L.startMission('M07-10');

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

let r = await L.step('Set the camera to top down and confirm the readout', 'The CAMERA readout reads TOP, with no Reset camera call', async p => {
  await h.ensurePanel('Camera panel');
  const top = btn('Top down');
  if ((await top.getAttribute('aria-pressed')) !== 'true') { await L.click(top); await p.waitForTimeout(600); }
  await h.ensurePanelClosed('Camera panel');
  await p.waitForTimeout(300);
  await p.keyboard.press('Escape');
  await p.waitForTimeout(300);
});
let cam = await camera();
let s = await selection();
L.observe('Camera readout is "' + cam + '" (Reset camera deliberately not used, because it restores the isometric view). Selection: ' + s.inspector + ', badge "' + s.badge + '".');
note('Top-down asserted', r.screenshot, s, { camera: cam });

const { cal, check } = await coords.calibrateVerified(P, 18, 18);
out.calibration = check;
const b0 = await board();
out.board = b0;

const region = { x0: 3, y0: 2, x1: 22, y1: 13 };
const contained = await P.evaluate((box) => {
  const b = JSON.parse(localStorage.getItem('nexus.board.draft.v1'));
  return b.structures.filter(x => x.x >= box.x0 && x.y >= box.y0 && (x.x + x.parts[0].w) <= box.x1 && (x.y + x.parts[0].d) <= box.y1).map(x => x.name);
}, region);
out.contained = contained;

const c1 = cal ? coords.screenFor(cal, region.x0, region.y0) : null;
const c2 = cal ? coords.screenFor(cal, region.x1, region.y1) : null;
out.corners = { c1, c2 };

r = await L.step('Drag a marquee across several structures', 'The selection box appears with its counter', async p => {
  if (!c1 || !c2) return;
  await p.mouse.move(c1.sx, c1.sy, { steps: 10 });
  await p.mouse.down();
  await p.mouse.move(c2.sx, c2.sy, { steps: 18 });
  await p.waitForTimeout(500);
});
s = await selection();
L.observe('Mid-marquee from screen ' + JSON.stringify(c1) + ' to ' + JSON.stringify(c2) + ' (calibration verified: ' + (check && check.ok) + '): selection box reads "' + s.marquee + '".');
note('Marquee in progress', r.screenshot, s);

r = await L.step('Release the marquee', 'The enclosed objects become the selection', async p => {
  await p.mouse.up();
  await p.waitForTimeout(600);
});
s = await selection();
const afterMarquee = s;
L.observe('After release: inspector ' + s.inspector + ' reporting ' + s.count + ' objects selected; stored geometry says ' + contained.length + ' structures sit fully inside the box (' + contained.join(', ') + '); the board holds ' + b0.structures + ' structures, ' + b0.markers + ' markers and ' + b0.elements + ' attached elements.');
note('Marquee released', r.screenshot, s, { contained });

const centreOf = async (name) => {
  const t = await P.evaluate((n) => {
    const b = JSON.parse(localStorage.getItem('nexus.board.draft.v1'));
    const s2 = b.structures.find(x => x.name === n);
    return s2 ? { x: Math.floor(s2.x + s2.parts[0].w / 2), y: Math.floor(s2.y + s2.parts[0].d / 2) } : null;
  }, name);
  return t && cal ? coords.screenFor(cal, t.x, t.y) : null;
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
out.camera = await camera();
out.diagnostics = L.active.errors;
return out;
