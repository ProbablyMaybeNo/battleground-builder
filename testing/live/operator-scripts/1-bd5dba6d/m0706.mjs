// M07-06 - inspector content and disclosures.
// Host is Building 01 (5,9 6x4), not Building 03: the leader line's endpoint
// showed the inspector's left edge at canvas x ~1003, and Building 03 maps to
// sx 1005-1040, i.e. underneath the panel. Building 01 maps to ~585-620.
// Calibration runs BEFORE startMission so a failed mapping cannot burn the ID.
const L = ctx.live, P = ctx.live.page, h = ctx.h;
const coords = await import('file:///C:/Users/Admin/AppData/Local/Temp/claude/D--AI-Workstation-Battleground-builder/bd5dba6d-d379-4b65-8283-39bd457c75c8/scratchpad/coords2.mjs');
const out = { steps: [] };
const HOST = 'Building 01';

const { cal, check } = await coords.calibrateVerified(P, [[8, 8], [18, 18], [26, 26]], 1);
out.calibration = check;
if (!cal) return { aborted: 'calibration not verified; mission not started', calibration: check };

const stateOf = (name) => P.evaluate((n) => {
  const b = JSON.parse(localStorage.getItem('nexus.board.draft.v1'));
  const s = b.structures.find(x => x.name === n);
  const byId = Object.fromEntries(b.structures.map(o => [o.id, o.name]));
  return {
    structure: s ? { name: s.name, type: s.type, x: s.x, y: s.y, w: s.parts[0].w, d: s.parts[0].d, floors: s.floors, height: s.height } : null,
    elements: b.elements.map(e => ({ name: e.name, type: e.type, parent: byId[e.parentId] ?? null, floor: e.floor, side: e.side, x: e.x, y: e.y, placement: e.placement ?? 'edge', id: e.id })),
  };
}, name);

const info = () => P.evaluate(() => ({
  name: document.querySelector('.inspector .popup-name')?.textContent ?? null,
  summary: document.querySelector('.inspector .popup-summary')?.textContent ?? null,
  attachmentTarget: document.querySelector('.inspector .attachment-target')?.textContent ?? null,
  backLink: document.querySelector('.inspector .back-link')?.textContent ?? null,
  propertyLines: [...document.querySelectorAll('.inspector .property-line')].map(p => p.textContent),
  disclosures: [...document.querySelectorAll('.inspector details')].map(d => ({ label: d.querySelector('summary')?.textContent ?? null, open: d.open })),
  entries: [...document.querySelectorAll('.inspector .entity-list button')].map(b => b.textContent),
  fields: [...document.querySelectorAll('.inspector input')].map(i => i.getAttribute('aria-label')).filter(Boolean),
  selects: [...document.querySelectorAll('.inspector select')].map(s => s.getAttribute('aria-label') || 'Structure type'),
  notice: document.querySelector('.status-notice')?.textContent ?? null,
  modeBadge: (document.querySelector('.mode-badge')?.textContent ?? '').trim(),
}));

const leader = () => P.evaluate(() => {
  const svg = document.querySelector('svg.inspector-leader');
  const path = svg?.querySelector('path');
  const dot = svg?.querySelector('circle');
  return {
    present: !!svg,
    d: path?.getAttribute('d') ?? null,
    segments: (path?.getAttribute('d') ?? '').split('L').length - 1,
    visibility: path?.style.visibility ?? null,
    cx: dot?.getAttribute('cx') ?? null, cy: dot?.getAttribute('cy') ?? null,
  };
});

const panelButton = (text) => P.locator('aside[id^="workspace-panel-"] button').filter({ hasText: text }).first();
const openDisclosure = async (label) => {
  const state = await P.evaluate((l) => {
    const d = [...document.querySelectorAll('.inspector details')].find(x => new RegExp(l).test(x.querySelector('summary')?.textContent || ''));
    return d ? d.open : null;
  }, label);
  if (state === false) {
    await L.click(P.locator('.inspector summary').filter({ hasText: label }).first());
    await P.waitForTimeout(350);
  }
  return state;
};
const selectFromList = async (name) => {
  await h.ensurePanel('Structures panel');
  await P.waitForTimeout(250);
  const onBoard = panelButton('On board');
  if ((await onBoard.count()) === 1 && (await onBoard.getAttribute('aria-pressed')) !== 'true') { await L.click(onBoard); await P.waitForTimeout(300); }
  await L.click(panelButton(name));
  await P.waitForTimeout(450);
};
// Press and release on the board: BoardScene starts an 'element' drag on
// pointerdown and commits addElement(p.x, p.z) on pointerup.
const clickBoard = async (bx, by) => {
  const pt = coords.screenFor(cal, bx, by);
  await P.mouse.move(pt.sx, pt.sy, { steps: 14 });
  await P.waitForTimeout(150);
  await P.mouse.down();
  await P.waitForTimeout(150);
  await P.mouse.up();
  await P.waitForTimeout(800);
  return pt;
};
const note = (label, shot, extra) => out.steps.push(Object.assign({ label, shot }, extra || {}));

L.startMission('M07-06');

// ---- setup: a multi-floor building with two elements ------------------------
let r = await L.step('Select the host building and raise it to two floors', 'The building becomes multi-floor with height following floors x 3', async p => {
  await selectFromList(HOST);
  await L.click(p.getByRole('button', { name: 'Increase floors' }));
  await p.waitForTimeout(600);
});
let i = await info(); let s = await stateOf(HOST);
out.setupFloors = { structure: s.structure, ui: i };
L.observe('Setup: ' + HOST + ' is now ' + s.structure.floors + ' floors at height ' + s.structure.height + '"; inspector summary "' + i.summary + '", attachment target "' + i.attachmentTarget + '"; notice "' + i.notice + '".');
note('Two floors', r.screenshot, { ui: i, state: s.structure });

r = await L.step('Start a doorway and click the south side of the building', 'Element mode is armed and a doorway attaches to the nearest edge', async p => {
  await L.click(p.locator('.inspector button').filter({ hasText: 'Doorway' }).first());
  await p.waitForTimeout(500);
  out.badgeDuringDoorway = (await info()).modeBadge;
  out.doorwayPoint = await clickBoard(8, 12);
});
i = await info(); s = await stateOf(HOST);
out.doorway = { elements: s.elements, ui: i, badge: out.badgeDuringDoorway };
L.observe('Pressed Doorway (mode badge read "' + out.badgeDuringDoorway + '") and clicked board cell 8,12 inside ' + HOST + ': the board now holds ' + s.elements.length + ' element(s) - ' + JSON.stringify(s.elements.map(e => e.name + ' floor ' + e.floor + ' ' + e.side)) + '; notice "' + i.notice + '"; mode badge now "' + i.modeBadge + '".');
note('Doorway placed', r.screenshot, { ui: i, elements: s.elements });

r = await L.step('Reselect the building, switch to floor 2 and add a window on the east side', 'A second element attaches on a different floor and side', async p => {
  // Reselecting matters: addElement treats a selected child of the same parent
  // as a reposition rather than a new element.
  await selectFromList(HOST);
  await L.click(p.getByRole('button', { name: 'Select floor 2' }));
  await p.waitForTimeout(400);
  await L.click(p.locator('.inspector button').filter({ hasText: 'Window' }).first());
  await p.waitForTimeout(500);
  out.badgeDuringWindow = (await info()).modeBadge;
  out.windowPoint = await clickBoard(10, 10);
});
i = await info(); s = await stateOf(HOST);
out.window = { elements: s.elements, ui: i, badge: out.badgeDuringWindow };
L.observe('Pressed Window on floor 2 (mode badge "' + out.badgeDuringWindow + '") and clicked board cell 10,10: the board holds ' + s.elements.length + ' element(s) - ' + JSON.stringify(s.elements.map(e => e.name + ' floor ' + e.floor + ' ' + e.side)) + '; notice "' + i.notice + '".');
note('Window placed', r.screenshot, { ui: i, elements: s.elements });

// ---- check 1: summary and the Dimensions disclosure -------------------------
r = await L.step('Reselect the building and expand Dimensions & appearance', 'The TYPE and SIZE summary matches the building and every field is present', async p => {
  await selectFromList(HOST);
  out.dimensionsWasOpen = await openDisclosure('Dimensions');
});
i = await info(); s = await stateOf(HOST);
const leaderStructure = await leader();
out.summaryCheck = { structure: s.structure, ui: i, leader: leaderStructure };
L.observe('Reselected ' + HOST + ': summary reads "' + i.summary + '" against stored type ' + s.structure.type + ', footprint ' + s.structure.w + ' x ' + s.structure.d + ', height ' + s.structure.height + '". Dimensions & appearance was ' + (out.dimensionsWasOpen === false ? 'closed and is now expanded' : 'already open') + ', exposing fields ' + JSON.stringify(i.fields) + ' plus the Structure type select. Disclosures present: ' + JSON.stringify(i.disclosures) + '.');
note('Summary and disclosure', r.screenshot, { ui: i, state: s.structure, leader: leaderStructure });

L.assess(1, (/Building/.test(i.summary || '') && new RegExp(s.structure.w + ' × ' + s.structure.d).test(i.summary || '')
  && new RegExp(s.structure.height + '″ H').test(i.summary || '')
  && ['Position X', 'Position Y', 'Footprint width', 'Footprint depth', 'Total floors', 'Opacity', 'Structure color'].every(f => i.fields.includes(f))
  && i.disclosures.some(d => /Dimensions/.test(d.label || '') && d.open === true)) ? 'PASSED' : 'FAILED',
  'The inspector summary reads "' + i.summary + '", which matches the stored structure exactly: type ' + s.structure.type + ', footprint ' + s.structure.w + ' x ' + s.structure.d + ', height ' + s.structure.height + '" for ' + s.structure.floors + ' floors. Expanding Dimensions & appearance exposed every field: ' + JSON.stringify(i.fields) + ', plus the Structure type select. Disclosure state after expanding: ' + JSON.stringify(i.disclosures) + '.');

// ---- check 2: the attached elements list ------------------------------------
r = await L.step('Expand the Attached elements list', 'Both elements are listed with their floor and side', async p => {
  out.attachedWasOpen = await openDisclosure('Attached elements');
});
i = await info(); s = await stateOf(HOST);
out.attached = { entries: i.entries, elements: s.elements };
L.observe('Attached elements expanded: the list shows ' + i.entries.length + ' entr(ies) ' + JSON.stringify(i.entries) + ', against stored elements ' + JSON.stringify(s.elements.map(e => e.name + ' floor ' + e.floor + ' ' + e.side)) + '.');
note('Attached elements list', r.screenshot, { ui: i, elements: s.elements });

r = await L.step('Click the window entry in the attached elements list', 'The element itself becomes the selection', async p => {
  await L.click(p.locator('.inspector .entity-list button').filter({ hasText: 'Window' }).first());
  await p.waitForTimeout(700);
});
i = await info();
const leaderElement = await leader();
out.elementSelected = { ui: i, leader: leaderElement };
L.observe('Clicked the Window entry: the inspector now shows "' + i.name + '" with back link "' + i.backLink + '" and property lines ' + JSON.stringify(i.propertyLines) + ', so the element itself is selected. Leader line while an element is selected: present ' + leaderElement.present + ', d ' + (leaderElement.d ? '"' + leaderElement.d + '"' : 'null') + '.');
note('Element selected from list', r.screenshot, { ui: i, leader: leaderElement });

const windowElement = (await stateOf(HOST)).elements.find(e => e.type === 'window');
L.assess(2, (out.attached.entries.length === 2
  && out.attached.entries.some(t => /Doorway/.test(t) && /Floor 1/.test(t) && /south/.test(t))
  && out.attached.entries.some(t => /Window/.test(t) && /Floor 2/.test(t) && /east/.test(t))
  && /Window/.test(i.name || '') && !!i.backLink) ? 'PASSED' : 'FAILED',
  'The Attached elements list showed both children with floor and side: ' + JSON.stringify(out.attached.entries) + ', matching the stored elements (doorway floor ' + (out.attached.elements.find(e => e.type === 'doorway')?.floor) + ' ' + (out.attached.elements.find(e => e.type === 'doorway')?.side) + ', window floor ' + (windowElement?.floor) + ' ' + (windowElement?.side) + '). Clicking the Window entry selected that element: the inspector switched to "' + i.name + '" with a back link reading "' + i.backLink + '" and element property lines ' + JSON.stringify(i.propertyLines) + '.');

// ---- check 3: the leader line ----------------------------------------------
r = await L.step('Reselect the structure and read the leader line', 'The leader line is drawn from the structure to the inspector while it is selected', async p => {
  await selectFromList(HOST);
});
i = await info();
const leaderAgain = await leader();
out.leaderFinal = leaderAgain;
L.observe('With ' + HOST + ' selected again the leader line is present ' + leaderAgain.present + ', visibility "' + leaderAgain.visibility + '", with ' + leaderAgain.segments + ' line segments and its anchor dot at (' + leaderAgain.cx + ', ' + leaderAgain.cy + '): d = "' + leaderAgain.d + '".');
note('Leader line restored', r.screenshot, { ui: i, leader: leaderAgain });

L.assess(3, (out.summaryCheck.leader.present && !!out.summaryCheck.leader.d && out.summaryCheck.leader.visibility === 'visible'
  && leaderAgain.present && !!leaderAgain.d && leaderAgain.visibility === 'visible' && leaderAgain.segments >= 2) ? 'PASSED' : 'FAILED',
  'While the structure was selected the leader line was drawn and visible both times it was measured: first d = "' + out.summaryCheck.leader.d + '" (visibility ' + out.summaryCheck.leader.visibility + '), and again after reselecting d = "' + leaderAgain.d + '" (visibility ' + leaderAgain.visibility + ', ' + leaderAgain.segments + ' segments, anchor dot at ' + leaderAgain.cx + ', ' + leaderAgain.cy + '). The path runs from the structure on the canvas to the inspector edge. By design it is drawn only for a single selected structure (SelectionGuides returns null otherwise), which is why selecting the child element gave present ' + out.elementSelected.leader.present + '.');

out.diagnostics = L.active.errors;
out.final = await stateOf(HOST);
out.interactions = L.active.interactions.map(x => ({ n: x.number, label: x.label, error: x.error ?? null, observed: !!x.observed }));
return out;
