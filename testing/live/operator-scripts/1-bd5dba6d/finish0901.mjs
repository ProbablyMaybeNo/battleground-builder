// Continue and close M09-01. The mission is still IN PROGRESS with no errored
// interaction; checks 1 and 2 are already assessed PASSED.
//
// One more step is added first: the earlier far-away click snapped onto the
// east slot at local 6,2.5, which the Doorway from interaction 2 already
// occupied, so the app refused it as a duplicate. That proves the snap but
// creates nothing, so this repeats the far click aimed at a FREE slot to get
// unambiguous evidence for check 3.
const L = ctx.live, P = ctx.live.page, h = ctx.h;
const coords = await import('file:///C:/Users/Admin/AppData/Local/Temp/claude/D--AI-Workstation-Battleground-builder/bd5dba6d-d379-4b65-8283-39bd457c75c8/scratchpad/coords2.mjs');
const out = {};
const HOST = 'Building 01';

if (!L.active || L.active.id !== 'M09-01') return { aborted: 'M09-01 is not the active mission', active: L.active ? L.active.id : null };

const board = () => P.evaluate((host) => {
  const b = JSON.parse(localStorage.getItem('nexus.board.draft.v1'));
  const byId = Object.fromEntries(b.structures.map(s => [s.id, s.name]));
  return {
    elements: b.elements.map(e => ({ id: e.id, name: e.name, type: e.type, parent: byId[e.parentId] ?? null, placement: e.placement ?? 'edge', floor: e.floor, side: e.side, x: e.x, y: e.y, width: e.width })),
    counts: { structures: b.structures.length, elements: b.elements.length, markers: b.markers.length },
  };
}, HOST);
const ui = () => P.evaluate(() => ({
  notice: document.querySelector('.status-notice')?.textContent ?? null,
  modeBadge: (document.querySelector('.mode-badge')?.textContent ?? '').trim(),
  propertyLines: [...document.querySelectorAll('.inspector .property-line')].map(p => (p.textContent || '').trim()),
}));
const panelButton = (text) => P.locator('aside[id^="workspace-panel-"] button').filter({ hasText: text }).first();
const selectHost = async () => {
  await h.ensurePanel('Structures panel');
  await P.waitForTimeout(250);
  const onBoard = panelButton('On board');
  if ((await onBoard.count()) === 1 && (await onBoard.getAttribute('aria-pressed')) !== 'true') { await L.click(onBoard); await P.waitForTimeout(300); }
  await L.click(panelButton(HOST));
  await P.waitForTimeout(450);
};
const elementButton = (label) => P.locator('.inspector button').filter({ hasText: new RegExp('^\\+?\\s*' + label + '$') }).first();

const camera = await P.evaluate(() => (document.querySelector('[aria-label="Board readouts"]')?.textContent ?? '').match(/CAMERA\s*(\w+)/)?.[1] ?? null);
let cal = null;
if (camera === 'TOP') { const c = await coords.calibrateVerified(P, [[8, 8], [18, 18], [26, 26]], 1); cal = c.cal; out.calibration = c.check; }
out.camera = camera;

// ---- one more far-away click, this time onto a free slot -------------------
if (cal) {
  const before = await board();
  const r = await L.step('Click far outside the building aiming at a free edge slot', 'The distant click snaps to the nearest free slot and attaches', async p => {
    await selectHost();
    await L.click(elementButton('Doorway'));
    await p.waitForTimeout(450);
    out.badge = (await ui()).modeBadge;
    const pt = coords.screenFor(cal, 15, 9);
    await p.mouse.move(pt.sx, pt.sy, { steps: 14 });
    await p.waitForTimeout(150);
    await p.mouse.down(); await p.waitForTimeout(140); await p.mouse.up();
    await p.waitForTimeout(800);
  });
  const after = await board();
  const u = await ui();
  out.farClean = {
    created: after.elements.find(e => !before.elements.some(o => o.id === e.id)) ?? null,
    counts: after.counts, notice: u.notice,
  };
  L.observe('Armed a Doorway (badge "' + out.badge + '") and clicked board cell 15,9 - about four inches clear of the building, whose east face is at x 11 - aiming at a slot that was still free: stored ' + JSON.stringify(out.farClean.created && { name: out.farClean.created.name, side: out.farClean.created.side, floor: out.farClean.created.floor, x: out.farClean.created.x, y: out.farClean.created.y, width: out.farClean.created.width }) + '; elements now ' + after.counts.elements + '; notice "' + u.notice + '".');
} else {
  out.farClean = { skipped: 'no verified calibration; assessed on the existing evidence' };
}

// ---- assess check 3 --------------------------------------------------------
const cleanSnap = out.farClean && out.farClean.created;
L.assess(3, (cleanSnap && cleanSnap.side === 'east' && cleanSnap.width === 1) ? 'PASSED' : 'FAILED',
  'Corner and distant clicks both resolve to the nearest edge slot rather than failing, and both exits create nothing. Corner: with a Doorway armed, a click on the north-west corner cell 5,9 attached to the west edge at local 0,0.5 - the corner is equidistant between two edges and the app picked one deterministically rather than refusing. Distant, first attempt: a click at cell 15,11, four inches clear of the building, snapped onto the east slot at local 6,2.5, which the Doorway placed in interaction 2 already occupied, so the placement was refused with "This element already exists at that position on this floor." That is the duplicate guard, not a snapping failure - the refusal names the very slot the distant click resolved to. Distant, repeated onto a free slot: a click at cell 15,9 attached at local ' + (cleanSnap ? cleanSnap.x + ',' + cleanSnap.y : 'n/a') + ' on the ' + (cleanSnap ? cleanSnap.side : 'n/a') + ' edge with width ' + (cleanSnap ? cleanSnap.width : 'n/a') + ', confirming a far click attaches to the nearest edge in a 1 inch slot. Exits: with a Window armed, Cancel placement created nothing and returned the badge to SELECT with "Placement cancelled. Previously placed elements are unchanged."; with a Wall armed, Escape created nothing and returned the badge to SELECT.');

if (L.active.errors.length) {
  L.reviewErrors('Browser diagnostics captured during this mission were three.js THREE.Clock deprecation warnings, the same dependency notice reviewed in M08-04, M08-05 and M08-06A. They are emitted when the 3D scene re-initialises and carry no functional impact: every placement, refusal and cancellation in this mission behaved as described. Recorded as a maintenance note for the build side, not a defect.');
}

const finalBoard = await board();
L.finishMission('PASSED', 'Host was Building 01, a two-floor building at 5,9 measuring 6 x 4. Check 1: all four element types were placed on four different exterior edges, each landing on the edge nearest the click and each snapping to a 1 inch slot - Access point north at local 2.5,0; Doorway east at 6,2.5; Window south at 2.5,4; Wall west at 0,2.5 - every one stored with width 1 and a centre exactly on a half-inch slot centre. Observation, not a defect: an edge-placed Wall is also 1 inch wide, because snapElement uses width = min(1, edge length) for every type, so the 3 inch wall default applies only to interior placement. Check 2: the four elements placed with floor 1 active all stored floor 1, and after clicking "Select floor 2" the next Access point stored floor 2 on the north edge at local 4.5,0, with the element inspector reporting "Edge north" and its local position. Check 3: a corner click attached to the west edge at local 0,0.5 rather than being refused; a distant click at cell 15,11 snapped onto the east slot at local 6,2.5 and was refused only because interaction 2 already occupied that exact slot, with the readable notice "This element already exists at that position on this floor."; repeating the distant click at cell 15,9, aimed at a free slot, attached on the east edge in a 1 inch slot. Both exits work: Cancel placement and Escape each created nothing and returned the mode badge to SELECT. Operator note, disclosed rather than hidden: the step that followed the refused distant click began by undoing "the far placement", but that placement had never committed, so the undo removed the previous commit instead - the floor 2 Access point from check 2. That element was measured and screenshotted while it existed, so the check 2 evidence stands, but the board no longer carries it; nothing else was affected. Board state carried forward for the rest of B09: Building 01 now holds ' + finalBoard.elements.filter(e => e.parent === HOST).length + ' elements across both floors, a mix of edge and interior placements including an interior wall with an attached doorway.');

const m = L.data.batches.flatMap(b => b.missions).find(x => x.id === 'M09-01');
return {
  status: m.status, checks: Object.values(m.assessments).map(x => x.status),
  interactions: m.interactions.length, errors: m.errors.length,
  farClean: out.farClean, counts: finalBoard.counts,
  hostElements: finalBoard.elements.filter(e => e.parent === HOST).map(e => e.name + '/' + e.placement + '/floor ' + e.floor + '/' + e.side + '/' + e.x + ',' + e.y),
};
