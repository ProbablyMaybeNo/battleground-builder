// M09-02 - interior placement: cutaway, preview, rotation, length, bounds.
//
// The preview label is the instrument. Entities.tsx line 58 renders, for a
// selected element mesh, a .scene-label whose heading is "CLICK TO PLACE" or
// "OUTSIDE BUILDING" (invalid = !elementFits) and whose sub-span carries
// "Floor N" plus, for interior placement, " · {width}″ · {0°|90°}".
// BoardScene line 215 always passes selected for the preview, so the label is
// present whenever an interior element is armed and the pointer is over the
// board.
//
// This mission places nothing when it passes: it only previews, rotates,
// resizes and then tries one out-of-bounds click, which must be refused.
// Everything before startMission is pre-flight, so a failure there cannot burn
// the mission ID.
const L = ctx.live, P = ctx.live.page, h = ctx.h;
const coords = await import('file:///C:/Users/Admin/AppData/Local/Temp/claude/D--AI-Workstation-Battleground-builder/bd5dba6d-d379-4b65-8283-39bd457c75c8/scratchpad/coords2.mjs');
const out = { steps: [], preflight: {} };
const HOST = 'Building 01';

const readCamera = () => P.evaluate(() => (document.querySelector('[aria-label="Board readouts"]')?.textContent ?? '').match(/CAMERA\s*(\w+)/)?.[1] ?? null);
const board = () => P.evaluate((host) => {
  const b = JSON.parse(localStorage.getItem('nexus.board.draft.v1'));
  const s = b.structures.find(x => x.name === host);
  return {
    host: s ? { id: s.id, x: s.x, y: s.y, w: s.parts[0].w, d: s.parts[0].d, floors: s.floors } : null,
    elementIds: b.elements.map(e => e.id),
    counts: { structures: b.structures.length, elements: b.elements.length, markers: b.markers.length },
  };
}, HOST);
// Every scene label on screen, plus the one that belongs to the live preview.
const labels = () => P.evaluate(() => {
  const all = [...document.querySelectorAll('.scene-label')].map(el => (el.textContent || '').replace(/\s+/g, ' ').trim());
  return { all, preview: all.find(t => /CLICK TO PLACE|OUTSIDE BUILDING/.test(t)) ?? null };
});
const ui = () => P.evaluate(() => ({
  notice: document.querySelector('.status-notice')?.textContent ?? null,
  modeBadge: (document.querySelector('.mode-badge')?.textContent ?? '').trim(),
  hint: document.querySelector('.inspector .hint')?.textContent ?? null,
  lengthValue: [...document.querySelectorAll('.inspector input')].find(i => (i.getAttribute('aria-label') || '') === 'Element length')?.value ?? null,
  placementTabs: [...document.querySelectorAll('.inspector button')].filter(b => /Exterior edges|Inside building/.test(b.textContent || '')).map(b => (b.textContent || '').trim() + '=' + b.getAttribute('aria-pressed')),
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
const ensureInteriorTab = async () => {
  const pressed = await P.evaluate(() => {
    const b = [...document.querySelectorAll('.inspector button')].find(x => /Inside building/.test(x.textContent || ''));
    return b ? b.getAttribute('aria-pressed') : null;
  });
  if (pressed !== 'true') { await L.click(P.locator('.inspector button').filter({ hasText: 'Inside building' }).first()); await P.waitForTimeout(400); }
  return pressed;
};
// Moving the pointer is what drives elementPreview; no button is pressed.
const hover = async (bx, by) => {
  const pt = coords.screenFor(cal, bx, by);
  await P.mouse.move(pt.sx, pt.sy, { steps: 12 });
  await P.waitForTimeout(450);
  return pt;
};
const note = (label, shot, extra) => out.steps.push(Object.assign({ label, shot }, extra || {}));

// ---------- pre-flight ------------------------------------------------------
out.preflight.cameraBefore = await readCamera();
if (out.preflight.cameraBefore !== 'TOP') {
  try { await h.ensurePanel('Camera panel'); await P.waitForTimeout(400); } catch (e) { out.preflight.cameraPanelError = String(e && e.message ? e.message : e); }
  const top = P.getByRole('button', { name: 'Top down', exact: true });
  if (await top.count()) { await L.click(top); await P.waitForTimeout(800); }
}
out.preflight.cameraAfter = await readCamera();
if (out.preflight.cameraAfter !== 'TOP') return { aborted: 'camera is ' + out.preflight.cameraAfter + ', not TOP', preflight: out.preflight };

const { cal, check } = await coords.calibrateVerified(P, [[8, 8], [18, 18], [26, 26]], 1);
out.calibration = check;
if (!cal) return { aborted: 'calibration not verified', calibration: check };

const start = await board();
if (!start.host) return { aborted: 'host not found', host: null };
out.start = start;

await selectHost();
out.preflight.interiorWas = await ensureInteriorTab();
await L.click(elementButton('Wall'));
await P.waitForTimeout(500);
out.preflight.armedBadge = (await ui()).modeBadge;
const probes = {};
for (const [key, loc] of [
  ['Rotate 90', P.locator('.inspector button').filter({ hasText: 'Rotate 90' }).first()],
  ['Element length', P.getByLabel('Element length')],
]) probes[key] = { count: await loc.count(), visible: (await loc.count()) ? await loc.first().isVisible() : false };
const centre = Math.floor(start.host.x + start.host.w / 2);
const middle = Math.floor(start.host.y + start.host.d / 2);
await hover(centre, middle);
out.preflight.previewLabel = (await labels()).preview;
probes['preview label'] = { count: out.preflight.previewLabel ? 1 : 0, visible: !!out.preflight.previewLabel };
await P.keyboard.press('Escape');
await P.waitForTimeout(500);
out.preflight.afterEscape = (await ui()).modeBadge;
out.preflight.probes = probes;
const missing = Object.entries(probes).filter(([, v]) => v.count !== 1 || !v.visible).map(([k]) => k);
if (missing.length) return { aborted: 'locators missing: ' + missing.join(', '), preflight: out.preflight };

// ---------- the mission -----------------------------------------------------
L.startMission('M09-02');

// ---- check 1: cutaway and a preview that follows the pointer ---------------
let r = await L.step('Arm an interior wall and sweep the pointer across the building', 'The cutaway hint appears and the preview follows the pointer', async () => {
  await selectHost();
  await ensureInteriorTab();
  out.interiorHint = (await ui()).hint;
  await L.click(elementButton('Wall'));
  await P.waitForTimeout(500);
  out.armedBadge = (await ui()).modeBadge;
  out.sweep = [];
  for (const [bx, by] of [[start.host.x + 1, start.host.y + 1], [centre, middle], [start.host.x + 4, start.host.y + 2]]) {
    const pt = await hover(Math.floor(bx), Math.floor(by));
    out.sweep.push({ cell: [Math.floor(bx), Math.floor(by)], screen: pt, label: (await labels()).preview });
  }
});
let u = await ui();
L.observe('Switched to Inside building (hint "' + out.interiorHint + '") and armed a Wall (badge "' + out.armedBadge + '"). Sweeping the pointer across three interior cells produced preview labels ' + JSON.stringify(out.sweep.map(s => s.cell.join(',') + ' -> "' + s.label + '"')) + ', so a preview exists at each position and reports the cutaway floor, its length and its angle; placement tabs read ' + JSON.stringify(u.placementTabs) + '.');
note('Interior preview follows pointer', r.screenshot, { sweep: out.sweep, ui: u });

L.assess(1, (out.sweep.length === 3 && out.sweep.every(s => s.label && /CLICK TO PLACE/.test(s.label))
  && /cutaway/i.test(out.interiorHint || '')
  && out.armedBadge.startsWith('ATTACH ELEMENT')) ? 'PASSED' : 'FAILED',
  'Choosing "Inside building" put the inspector into the floor cutaway, with the hint reading "' + out.interiorHint + '", and arming a Wall raised the badge "' + out.armedBadge + '". The interior preview tracked the pointer across three separate cells inside the building, reporting ' + JSON.stringify(out.sweep.map(s => s.cell.join(',') + ' -> ' + s.label)) + '. Each label reads "CLICK TO PLACE" with the cutaway floor, the current length and the current angle, which is the preview mesh following the pointer rather than a static overlay.');

// ---- check 2: rotation and length ------------------------------------------
r = await L.step('Rotate the preview with the button, then with the R key', 'The preview angle flips each time', async p => {
  await hover(centre, middle);
  out.angle0 = (await labels()).preview;
  await L.click(p.locator('.inspector button').filter({ hasText: 'Rotate 90' }).first());
  await p.waitForTimeout(500);
  await hover(centre, middle);
  out.angleAfterButton = (await labels()).preview;
  await p.keyboard.press('r');
  await p.waitForTimeout(500);
  await hover(centre, middle);
  out.angleAfterKey = (await labels()).preview;
});
u = await ui();
const angleOf = (t) => (t || '').match(/(\d+)°/)?.[1] ?? null;
out.angles = { start: angleOf(out.angle0), afterButton: angleOf(out.angleAfterButton), afterKey: angleOf(out.angleAfterKey) };
L.observe('Preview angle started at ' + out.angles.start + '°, became ' + out.angles.afterButton + '° after pressing "Rotate 90° (R)", and returned to ' + out.angles.afterKey + '° after pressing the R key: labels ' + JSON.stringify([out.angle0, out.angleAfterButton, out.angleAfterKey]) + '.');
note('Rotation', r.screenshot, { angles: out.angles, ui: u });

r = await L.step('Set the element length to 6, then to its minimum and past its maximum', 'The length clamps to 0.25 and 120 and the preview follows', async p => {
  const f = p.getByLabel('Element length');
  out.lengths = [];
  for (const value of ['6', '0.25', '200']) {
    await L.click(f);
    await f.fill(value);
    await p.keyboard.press('Tab');
    await p.waitForTimeout(500);
    await hover(centre, middle);
    out.lengths.push({ typed: value, field: (await ui()).lengthValue, label: (await labels()).preview });
  }
});
u = await ui();
const widthOf = (t) => (t || '').match(/([\d.]+)″/)?.[1] ?? null;
out.widths = out.lengths.map(l => ({ typed: l.typed, field: l.field, previewWidth: widthOf(l.label) }));
L.observe('Element length typed 6, 0.25 and 200 against a field declared min 0.25, max 120: the field settled on ' + JSON.stringify(out.lengths.map(l => l.field)) + ' and the preview label reported widths ' + JSON.stringify(out.widths.map(w => w.previewWidth)) + ', so the value clamps at both ends and the preview updates live.');
note('Element length', r.screenshot, { lengths: out.lengths, ui: u });

L.assess(2, (out.angles.start !== out.angles.afterButton && out.angles.afterButton !== out.angles.afterKey
  && out.angles.start === out.angles.afterKey
  && out.widths[0].previewWidth === '6' && out.widths[1].previewWidth === '0.25'
  && out.lengths[2].field === '120' && out.widths[2].previewWidth === '120') ? 'PASSED' : 'FAILED',
  'Rotation works from both routes and is a true toggle: the preview angle read ' + out.angles.start + '°, flipped to ' + out.angles.afterButton + '° when "Rotate 90° (R)" was pressed, and returned to ' + out.angles.afterKey + '° when the R key was pressed. Element length accepts its declared range and drives the preview live: typing 6 gave a field of "' + out.lengths[0].field + '" and a preview width of ' + out.widths[0].previewWidth + '″; typing 0.25 gave "' + out.lengths[1].field + '" and ' + out.widths[1].previewWidth + '″; typing 200, above the maximum, clamped the field to "' + out.lengths[2].field + '" with the preview following at ' + out.widths[2].previewWidth + '″.');

// ---- check 3: outside the building ------------------------------------------
const beforeOutside = await board();
r = await L.step('Move the preview outside the building and click there', 'The preview warns OUTSIDE BUILDING and the placement is refused', async p => {
  const f = p.getByLabel('Element length');
  await L.click(f); await f.fill('3'); await p.keyboard.press('Tab');
  await p.waitForTimeout(400);
  await hover(start.host.x + start.host.w + 4, middle);
  out.outsideLabel = (await labels()).preview;
  const pt = coords.screenFor(cal, Math.floor(start.host.x + start.host.w + 4), middle);
  await p.mouse.move(pt.sx, pt.sy, { steps: 8 });
  await p.mouse.down(); await p.waitForTimeout(140); await p.mouse.up();
  await p.waitForTimeout(800);
});
let b = await board();
u = await ui();
out.outside = {
  label: out.outsideLabel,
  created: b.elementIds.filter(id => !beforeOutside.elementIds.includes(id)).length,
  counts: b.counts, notice: u.notice, badge: u.modeBadge,
};
L.observe('Moved the preview to a cell four inches beyond the east face: the label read "' + out.outsideLabel + '". Clicking there created ' + out.outside.created + ' element(s) - the count stayed at ' + b.counts.elements + ' - with notice "' + u.notice + '"; the badge is still "' + u.modeBadge + '", so the tool stays armed rather than silently exiting.');
note('Outside building refused', r.screenshot, { outside: out.outside, ui: u });

r = await L.step('Press Escape to leave interior placement', 'Element mode ends with nothing created', async p => {
  await p.keyboard.press('Escape');
  await p.waitForTimeout(600);
});
b = await board();
u = await ui();
out.exit = { counts: b.counts, badge: u.modeBadge, createdOverall: b.counts.elements - out.start.counts.elements };
L.observe('Pressed Escape: the badge is back to "' + u.modeBadge + '" and the element count is ' + b.counts.elements + ', unchanged from the ' + out.start.counts.elements + ' this mission started with, so previewing, rotating and resizing created nothing.');
note('Exited placement', r.screenshot, { exit: out.exit, ui: u });

L.assess(3, (/OUTSIDE BUILDING/.test(out.outside.label || '')
  && out.outside.created === 0
  && /inside the building/i.test(out.outside.notice || '')
  && out.exit.createdOverall === 0) ? 'PASSED' : 'FAILED',
  'With an interior wall armed, moving the preview to a cell four inches beyond the building\'s east face changed the preview label to "' + out.outside.label + '", replacing the "CLICK TO PLACE" heading seen while inside. Clicking at that position was refused: no element was created, the count stayed at ' + out.outside.counts.elements + ', and the notice read "' + out.outside.notice + '". The tool remained armed afterwards ("' + out.outside.badge + '") rather than exiting silently, and pressing Escape then returned the badge to "' + out.exit.badge + '" with the element count still ' + out.exit.counts.elements + ', unchanged across the whole mission.');

out.diagnostics = L.active.errors;
out.final = await board();
out.interactions = L.active.interactions.map(x => ({ n: x.number, label: x.label, error: x.error ?? null, observed: !!x.observed }));
return out;
