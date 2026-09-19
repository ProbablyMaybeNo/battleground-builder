const L = ctx.live, P = ctx.live.page, h = ctx.h;
const coords = await import('file:///C:/Users/Admin/AppData/Local/Temp/claude/D--AI-Workstation-Battleground-builder/bd5dba6d-d379-4b65-8283-39bd457c75c8/scratchpad/coords.mjs');
const out = { steps: [], attempts: [] };
const btn = (name) => P.getByRole('button', { name, exact: true });

const state = () => P.evaluate(() => {
  const b = JSON.parse(localStorage.getItem('nexus.board.draft.v1'));
  return {
    structures: b.structures.length,
    latest: b.structures.length ? (() => { const s = b.structures[b.structures.length - 1]; return { name: s.name, x: s.x, y: s.y, parts: JSON.stringify(s.parts) }; })() : null,
    badge: document.querySelector('.mode-badge')?.textContent?.trim() ?? null,
    notice: document.querySelector('.status-notice')?.textContent ?? null,
    readouts: document.querySelector('[aria-label="Board readouts"]')?.textContent ?? null,
  };
});
const freeBlock = () => P.evaluate(() => {
  const b = JSON.parse(localStorage.getItem('nexus.board.draft.v1'));
  const cells = new Set();
  for (const s of b.structures) for (const part of s.parts || []) {
    for (let x = Math.floor(s.x + part.x); x < Math.ceil(s.x + part.x + part.w); x++)
      for (let y = Math.floor(s.y + part.y); y < Math.ceil(s.y + part.y + part.d); y++) cells.add(x + ',' + y);
  }
  for (let x = 1; x <= b.width - 7; x++) for (let y = 1; y <= b.depth - 6; y++) {
    let ok = true;
    for (let dx = -1; dx <= 6 && ok; dx++) for (let dy = -1; dy <= 5 && ok; dy++) if (cells.has((x + dx) + ',' + (y + dy))) ok = false;
    if (ok) return { x, y };
  }
  return null;
});
// Build mode must be asserted, not assumed: the previous run silently orbited
// because the editor was left in Select with the panel on its On board tab.
const ensureBuild = async (type) => {
  await h.typesTab();
  const pick = P.locator('aside[id^="workspace-panel-"] button[aria-pressed]').filter({ hasText: type }).first();
  const pf = await h.probe(pick);
  if (pf.count === 1 && pf.visible) await L.click(pick);
  await P.waitForTimeout(250);
  return await P.evaluate(() => document.querySelector('.mode-badge')?.textContent?.trim() ?? null);
};
const note = (label, shot, extra) => out.steps.push(Object.assign({ label, shot }, extra || {}));

L.finishMission('BLOCKED', 'Harness error, not an app defect: the editor was left in Select mode with the Structures panel on its On board tab after the M06-04 cleanup, so my type pick never landed and every "right-drag" was an orbit gesture rather than a build gesture. The board is visibly rotated in the interaction 5 screenshot and the toolbar reads Select V = true throughout, so the five 20 to 20 readings prove nothing about gesture cancellation. Re-run appended as M06-08, which resets the camera and asserts the BUILD badge before every drag.');
out.finished = 'M06-05 BLOCKED';

L.addMission('B06', {
  id: 'M06-08',
  name: 'Cancelling a drawing gesture (corrected run)',
  precondition: 'Blank area available on the 36 by 36 board; re-run of M06-05, which orbited instead of building because Build mode was never active.',
  checks: [
    'Esc mid-drag cancels the preview and creates nothing',
    'Releasing the right button outside the canvas, over the toolbar and below the canvas, creates nothing',
    'A press that starts off-board is ignored, and the next normal drag after any cancel places a structure',
  ],
});

L.startMission('M06-08');

let r = await L.step('Reset the camera to top down and select the Building type', 'Build mode is active with a clean top-down view', async p => {
  await h.ensurePanel('Camera panel');
  await L.click(btn('Top down'));
  await p.waitForTimeout(400);
  await h.ensurePanelClosed('Camera panel');
  await p.waitForTimeout(200);
  await ensureBuild('Building');
});
let s = await state();
L.observe('Camera reset to top down and Building selected: mode badge "' + s.badge + '", structures ' + s.structures + ', readouts "' + s.readouts + '".');
note('Build mode ready', r.screenshot, { state: s });

const cal = await coords.calibrate(P);
const check = cal ? await coords.verify(P, cal, 18, 18) : null;
out.calibration = check;

let spot = await freeBlock();
let start = cal && spot ? coords.screenFor(cal, spot.x, spot.y) : null;
let end = cal && spot ? coords.screenFor(cal, spot.x + 4, spot.y + 3) : null;

const before1 = await state();
r = await L.step('Press Escape part-way through a footprint drag', 'The drag is cancelled and nothing is created', async p => {
  if (!start || !end) return;
  await p.mouse.move(start.sx, start.sy, { steps: 8 });
  await p.mouse.down({ button: 'right' });
  await p.mouse.move(end.sx, end.sy, { steps: 12 });
  await p.waitForTimeout(350);
  await p.keyboard.press('Escape');
  await p.waitForTimeout(250);
  await p.mouse.up({ button: 'right' });
  await p.waitForTimeout(500);
});
let after = await state();
out.attempts.push({ case: 'escape mid-drag', badgeBefore: before1.badge, before: before1.structures, after: after.structures, badgeAfter: after.badge, notice: after.notice });
L.observe('Escape mid-drag (badge was "' + before1.badge + '", now "' + after.badge + '"): structures ' + before1.structures + ' before, ' + after.structures + ' after; notice "' + after.notice + '". Calibration verified: ' + (check && check.ok) + '.');
note('Escape mid-drag', r.screenshot, { before: before1.structures, after: after.structures });

await ensureBuild('Building');
const before2 = await state();
r = await L.step('Release a footprint drag over the toolbar', 'The gesture is cancelled and nothing is created', async p => {
  if (!start) return;
  await p.mouse.move(start.sx, start.sy, { steps: 8 });
  await p.mouse.down({ button: 'right' });
  await p.mouse.move(start.sx + 60, start.sy + 40, { steps: 10 });
  await p.mouse.move(700, 24, { steps: 14 });
  await p.waitForTimeout(350);
  await p.mouse.up({ button: 'right' });
  await p.waitForTimeout(500);
});
after = await state();
out.attempts.push({ case: 'release over toolbar', badgeBefore: before2.badge, before: before2.structures, after: after.structures, notice: after.notice });
L.observe('Released over the toolbar (badge "' + before2.badge + '"): structures ' + before2.structures + ' before, ' + after.structures + ' after; notice "' + after.notice + '".');
note('Release over toolbar', r.screenshot, { before: before2.structures, after: after.structures });

await ensureBuild('Building');
const before3 = await state();
r = await L.step('Release a footprint drag below the canvas', 'The gesture is cancelled and nothing is created', async p => {
  if (!start) return;
  await p.mouse.move(start.sx, start.sy, { steps: 8 });
  await p.mouse.down({ button: 'right' });
  await p.mouse.move(start.sx + 50, start.sy + 30, { steps: 10 });
  await p.mouse.move(760, 890, { steps: 14 });
  await p.waitForTimeout(350);
  await p.mouse.up({ button: 'right' });
  await p.waitForTimeout(500);
});
after = await state();
out.attempts.push({ case: 'release below canvas', badgeBefore: before3.badge, before: before3.structures, after: after.structures, notice: after.notice });
L.observe('Released below the canvas (badge "' + before3.badge + '"): structures ' + before3.structures + ' before, ' + after.structures + ' after; notice "' + after.notice + '".');
note('Release below canvas', r.screenshot, { before: before3.structures, after: after.structures });

await ensureBuild('Building');
const before4 = await state();
r = await L.step('Start a drag over the rail and release on the board', 'A press that starts off-board is ignored', async p => {
  await p.mouse.move(37, 400, { steps: 8 });
  await p.mouse.down({ button: 'right' });
  await p.mouse.move(start ? start.sx : 760, start ? start.sy : 500, { steps: 14 });
  await p.waitForTimeout(350);
  await p.mouse.up({ button: 'right' });
  await p.waitForTimeout(500);
});
after = await state();
out.attempts.push({ case: 'press starts off board', badgeBefore: before4.badge, before: before4.structures, after: after.structures, notice: after.notice });
L.observe('Drag started over the rail (badge "' + before4.badge + '"): structures ' + before4.structures + ' before, ' + after.structures + ' after; notice "' + after.notice + '".');
note('Press starts off board', r.screenshot, { before: before4.structures, after: after.structures });

const badgeBeforeFinal = await ensureBuild('Building');
spot = await freeBlock();
start = cal && spot ? coords.screenFor(cal, spot.x, spot.y) : null;
end = cal && spot ? coords.screenFor(cal, spot.x + 3, spot.y + 2) : null;
const before5 = await state();
r = await L.step('Draw a normal footprint after all the cancelled gestures', 'The next drag still places a structure', async p => {
  if (!start || !end) return;
  await p.mouse.move(start.sx, start.sy, { steps: 8 });
  await p.mouse.down({ button: 'right' });
  await p.mouse.move(end.sx, end.sy, { steps: 12 });
  await p.waitForTimeout(350);
  await p.mouse.up({ button: 'right' });
  await p.waitForTimeout(600);
});
after = await state();
out.attempts.push({ case: 'normal drag after cancels', badgeBefore: badgeBeforeFinal, before: before5.structures, after: after.structures, notice: after.notice, latest: after.latest });
L.observe('Normal drag after the cancelled gestures at board cell ' + JSON.stringify(spot) + ' (badge "' + badgeBeforeFinal + '"): structures ' + before5.structures + ' before, ' + after.structures + ' after; newest "' + (after.latest ? after.latest.name : 'none') + '" at x ' + (after.latest ? after.latest.x : '?') + ', y ' + (after.latest ? after.latest.y : '?') + '; notice "' + after.notice + '".');
note('Normal drag still works', r.screenshot, { before: before5.structures, after: after.structures });

out.final = await state();
out.diagnostics = L.active.errors;
return out;
