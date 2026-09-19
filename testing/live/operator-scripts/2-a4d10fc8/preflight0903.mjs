// M09-03 pre-flight. Read-only: no mission is started and nothing is clicked on
// the canvas. Restores Top down (the reattach reload reset the camera to ISO),
// calibrates, then bracket-tests the mapping to +/-0.25 inch at the slot
// boundaries the mission aims at, and confirms a Window preview snaps to the wall.
//
// Geometry (model.ts interiorElement): an opening within 0.85 inch of a candidate
// on an interior wall of the same floor attaches to it. With snap on, the offset
// along the wall is round(pointer - wall centre) clamped to +/-(wall - opening)/2.
// Building 01's wall is north-facing, 3 inch, centred at local 3,3 on floor 1, so
// 1 inch openings have slots at local x 2, 3 (M08-05 doorway) and 4.
const L = ctx.live, P = ctx.live.page, h = ctx.h;
const coords = await import('file:///C:/Users/Admin/AppData/Local/Temp/claude/D--AI-Workstation-Battleground-builder/bd5dba6d-d379-4b65-8283-39bd457c75c8/scratchpad/coords2.mjs');
const out = {};
if (L.active) return { aborted: 'mission active: ' + L.active.id };
const HOST = 'Building 01';

const readCamera = () => P.evaluate(() => (document.querySelector('[aria-label="Board readouts"]')?.textContent ?? '').match(/CAMERA\s*(\w+)/)?.[1] ?? null);
const readCell = async () => {
  const text = await P.evaluate(() => document.querySelector('.coordinates')?.textContent ?? '');
  const m = text.match(/X\s*(\d+)\s*Y\s*(\d+)/);
  return m ? [Number(m[1]), Number(m[2])] : null;
};
const board = () => P.evaluate((host) => {
  const b = JSON.parse(localStorage.getItem('nexus.board.draft.v1'));
  const s = b.structures.find(x => x.name === host);
  const children = s ? b.elements.filter(e => e.parentId === s.id) : [];
  const wall = children.find(e => e.type === 'wall' && e.placement === 'interior' && e.floor === 1);
  return {
    host: s ? { id: s.id, x: s.x, y: s.y, floors: s.floors } : null,
    wall: wall ?? null,
    onWall: wall ? children.filter(e => e.wallId === wall.id) : [],
    counts: { structures: b.structures.length, elements: b.elements.length, markers: b.markers.length },
  };
}, HOST);
const labels = () => P.evaluate(() => [...document.querySelectorAll('.scene-label')].map(el => (el.textContent || '').replace(/\s+/g, ' ').trim()));

out.cameraBefore = await readCamera();
if (out.cameraBefore !== 'TOP') {
  await h.ensurePanel('Camera panel'); await P.waitForTimeout(400);
  const top = P.getByRole('button', { name: 'Top down', exact: true });
  out.topDownButtons = await top.count();
  if (out.topDownButtons === 1) { await L.click(top); await P.waitForTimeout(900); }
  await h.ensurePanelClosed('Camera panel'); await P.waitForTimeout(300);
}
out.cameraAfter = await readCamera();
if (out.cameraAfter !== 'TOP') return { aborted: 'camera is not TOP', out };

const start = await board();
out.start = start;
if (!start.host || !start.wall || start.wall.side !== 'north' || start.wall.width !== 3) return { aborted: 'wall precondition differs', out };

const { cal, check } = await coords.calibrateVerified(P, [[8, 8], [18, 18], [26, 26]], 1);
out.calibration = check;
if (!cal) return { aborted: 'calibration not verified', out };
out.pxPerInch = +(1 / Math.hypot(cal.xCoef[0], cal.xCoef[1])).toFixed(2);

// Exact board coordinate -> screen. screenFor targets cell centres (+0.5).
const at = (X, Y) => coords.screenFor(cal, X - 0.5, Y - 0.5);
const wx = start.host.x + start.wall.x, wy = start.host.y + start.wall.y;
out.wallBoard = { x: wx, y: wy };
const brackets = [
  [wx - 1.25, wy + 0.25, [Math.floor(wx - 1.25), Math.floor(wy + 0.25)]],
  [wx - 0.75, wy - 0.25, [Math.floor(wx - 0.75), Math.floor(wy - 0.25)]],
  [wx + 0.75, wy + 0.25, [Math.floor(wx + 0.75), Math.floor(wy + 0.25)]],
  [wx + 1.25, wy - 0.25, [Math.floor(wx + 1.25), Math.floor(wy - 0.25)]],
];
out.brackets = [];
for (const [X, Y, want] of brackets) {
  const pt = at(X, Y);
  await P.mouse.move(pt.sx, pt.sy, { steps: 6 });
  await P.waitForTimeout(180);
  const got = await readCell();
  out.brackets.push({ board: [X, Y], screen: pt, want, got, ok: !!got && got[0] === want[0] && got[1] === want[1] });
}
if (!out.brackets.every(b => b.ok)) return { aborted: 'bracket test failed: mapping not within 0.25 inch near the wall', out };

// Store for the mission script.
ctx.vars.m0903 = { cal, wx, wy, targets: {
  eastSlot: [wx + 1.2, wy + 0.1],   // local 4.2 -> slot +1 (x 4), 0.2 from candidate
  westSlot: [wx - 1.2, wy + 0.1],   // local 1.8 -> slot -1 (x 2)
  wide: [wx + 0.9, wy + 0.1],       // 2 inch opening: clamp +/-0.5 -> x 3.5, 0.4 from candidate
  centre: [wx + 0.0, wy + 0.1],     // slot 0, the M08-05 doorway's position
} };

// Locators and a non-committal preview: select host, Inside building, floor 1, arm Window, hover, Escape.
await h.ensurePanel('Structures panel'); await P.waitForTimeout(250);
const panelButton = (text) => P.locator('aside[id^="workspace-panel-"] button').filter({ hasText: text }).first();
const onBoard = panelButton('On board');
if ((await onBoard.count()) === 1 && (await onBoard.getAttribute('aria-pressed')) !== 'true') { await L.click(onBoard); await P.waitForTimeout(300); }
await L.click(panelButton(HOST)); await P.waitForTimeout(450);
const probes = {};
const probe = async (key, loc) => { probes[key] = await h.probe(loc); return loc; };
const interior = await probe('Inside building', P.locator('.inspector button').filter({ hasText: 'Inside building' }));
out.interiorPressed = await interior.getAttribute('aria-pressed');
if (out.interiorPressed !== 'true') { await L.click(interior); await P.waitForTimeout(350); }
const floor1 = await probe('Select floor 1', P.locator('.inspector').getByRole('button', { name: 'Select floor 1', exact: true }));
out.floor1Pressed = await floor1.getAttribute('aria-pressed');
if (out.floor1Pressed !== 'true') { await L.click(floor1); await P.waitForTimeout(300); }
await probe('Doorway', P.locator('.inspector button').filter({ hasText: /^\+?\s*Doorway$/ }));
const win = await probe('Window', P.locator('.inspector button').filter({ hasText: /^\+?\s*Window$/ }));
await probe('Attached elements', P.locator('.inspector summary').filter({ hasText: 'Attached elements' }));
await L.click(win); await P.waitForTimeout(450);
await probe('Element length (armed)', P.locator('.inspector').getByLabel('Element length'));
const pt = at(...ctx.vars.m0903.targets.eastSlot);
await P.mouse.move(pt.sx, pt.sy, { steps: 10 }); await P.waitForTimeout(500);
out.previewEast = (await labels()).find(t => /CLICK TO PLACE|OUTSIDE BUILDING/.test(t)) ?? null;
out.badgeArmed = await P.evaluate(() => (document.querySelector('.mode-badge')?.textContent ?? '').trim());
await P.keyboard.press('Escape'); await P.waitForTimeout(500);
out.badgeAfterEscape = await P.evaluate(() => (document.querySelector('.mode-badge')?.textContent ?? '').trim());
out.probes = probes;
out.end = (await board()).counts;
out.unchanged = JSON.stringify(out.end) === JSON.stringify(start.counts);
out.ready = Object.values(probes).every(p => p.count === 1 && p.visible) && /SNAPPED TO WALL/.test(out.previewEast || '') && out.badgeAfterEscape === 'SELECT' && out.unchanged;
return out;
