ctx.live.startMission('M06-05');
// M06-05 cancel-gesture retest, prepared while the driver finishes M06-04.
// Uses the affine board<->screen mapping instead of the slow sweep.
const L = ctx.live, P = ctx.live.page, h = ctx.h;
const coords = await import('file:///C:/Users/Admin/AppData/Local/Temp/claude/D--AI-Workstation-Battleground-builder/bd5dba6d-d379-4b65-8283-39bd457c75c8/scratchpad/coords.mjs');
const out = { steps: [], attempts: [] };

const board = () => P.evaluate(() => {
  const b = JSON.parse(localStorage.getItem('nexus.board.draft.v1'));
  return {
    structures: b.structures.length,
    latest: b.structures.length ? (() => { const s = b.structures[b.structures.length - 1]; return { name: s.name, x: s.x, y: s.y, parts: JSON.stringify(s.parts) }; })() : null,
    notice: document.querySelector('.status-notice')?.textContent ?? null,
    readouts: document.querySelector('[aria-label="Board readouts"]')?.textContent ?? null,
    badge: document.querySelector('.mode-badge')?.textContent?.trim() ?? null,
  };
});
// Free 6x5 block with a one-inch margin, computed from stored geometry.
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
const pickType = async (name) => {
  await h.typesTab();
  const loc = P.locator('aside[id^="workspace-panel-"] button[aria-pressed]').filter({ hasText: name }).first();
  const pf = await h.probe(loc);
  if (pf.count === 1 && pf.visible) await L.click(loc);
  return pf;
};
const note = (label, shot, extra) => out.steps.push(Object.assign({ label, shot }, extra || {}));

const cal = await coords.calibrate(P);
out.calibration = cal ? { xCoef: cal.xCoef, yCoef: cal.yCoef } : null;
const check = cal ? await coords.verify(P, cal, 20, 20) : null;
out.calibrationCheck = check;

await pickType('Building');
let spot = await freeBlock();
let start = cal && spot ? coords.screenFor(cal, spot.x, spot.y) : null;
let end = cal && spot ? coords.screenFor(cal, spot.x + 4, spot.y + 3) : null;
const before1 = await board();

let r = await L.step('Press Escape part-way through a footprint drag', 'The drag is cancelled and nothing is created', async p => {
  if (!start || !end) return;
  await p.mouse.move(start.sx, start.sy, { steps: 8 });
  await p.mouse.down({ button: 'right' });
  await p.mouse.move(end.sx, end.sy, { steps: 12 });
  await p.waitForTimeout(300);
  await p.keyboard.press('Escape');
  await p.waitForTimeout(250);
  await p.mouse.up({ button: 'right' });
  await p.waitForTimeout(500);
});
let after = await board();
out.attempts.push({ case: 'escape mid-drag', before: before1.structures, after: after.structures, notice: after.notice });
L.observe('Calibration ' + (check && check.ok ? 'verified at board cell 20,20' : 'unverified') + '. Escape mid-drag from board cell ' + JSON.stringify(spot) + ': structures ' + before1.structures + ' before, ' + after.structures + ' after; badge "' + after.badge + '"; notice "' + after.notice + '".');
note('Escape mid-drag', r.screenshot, { before: before1.structures, after: after.structures });

const before2 = await board();
r = await L.step('Release a footprint drag over the toolbar, outside the canvas', 'The gesture is cancelled and nothing is created', async p => {
  if (!start) return;
  await p.mouse.move(start.sx, start.sy, { steps: 8 });
  await p.mouse.down({ button: 'right' });
  await p.mouse.move(start.sx + 60, start.sy + 40, { steps: 10 });
  await p.mouse.move(700, 24, { steps: 14 });
  await p.waitForTimeout(300);
  await p.mouse.up({ button: 'right' });
  await p.waitForTimeout(500);
});
after = await board();
out.attempts.push({ case: 'release over toolbar', before: before2.structures, after: after.structures, notice: after.notice });
L.observe('Released over the toolbar: structures ' + before2.structures + ' before, ' + after.structures + ' after; notice "' + after.notice + '"; readouts "' + after.readouts + '".');
note('Release over toolbar', r.screenshot, { before: before2.structures, after: after.structures });

const before3 = await board();
r = await L.step('Release a footprint drag below the canvas', 'The gesture is cancelled and nothing is created', async p => {
  if (!start) return;
  await p.mouse.move(start.sx, start.sy, { steps: 8 });
  await p.mouse.down({ button: 'right' });
  await p.mouse.move(start.sx + 50, start.sy + 30, { steps: 10 });
  await p.mouse.move(760, 890, { steps: 14 });
  await p.waitForTimeout(300);
  await p.mouse.up({ button: 'right' });
  await p.waitForTimeout(500);
});
after = await board();
out.attempts.push({ case: 'release below canvas', before: before3.structures, after: after.structures, notice: after.notice });
L.observe('Released below the canvas: structures ' + before3.structures + ' before, ' + after.structures + ' after; notice "' + after.notice + '".');
note('Release below canvas', r.screenshot, { before: before3.structures, after: after.structures });

const before4 = await board();
r = await L.step('Start a drag off the board, over the rail, and release on the board', 'A press that starts off-board is ignored', async p => {
  await p.mouse.move(37, 400, { steps: 8 });
  await p.mouse.down({ button: 'right' });
  await p.mouse.move(start ? start.sx : 700, start ? start.sy : 500, { steps: 14 });
  await p.waitForTimeout(300);
  await p.mouse.up({ button: 'right' });
  await p.waitForTimeout(500);
});
after = await board();
out.attempts.push({ case: 'press starts off board', before: before4.structures, after: after.structures, notice: after.notice });
L.observe('Drag started over the rail: structures ' + before4.structures + ' before, ' + after.structures + ' after; notice "' + after.notice + '".');
note('Press starts off board', r.screenshot, { before: before4.structures, after: after.structures });

const before5 = await board();
spot = await freeBlock();
start = cal && spot ? coords.screenFor(cal, spot.x, spot.y) : null;
end = cal && spot ? coords.screenFor(cal, spot.x + 3, spot.y + 2) : null;
r = await L.step('Draw a normal footprint after all the cancelled gestures', 'The next drag still works', async p => {
  if (!start || !end) return;
  await p.mouse.move(start.sx, start.sy, { steps: 8 });
  await p.mouse.down({ button: 'right' });
  await p.mouse.move(end.sx, end.sy, { steps: 12 });
  await p.waitForTimeout(300);
  await p.mouse.up({ button: 'right' });
  await p.waitForTimeout(600);
});
after = await board();
out.attempts.push({ case: 'normal drag after cancels', before: before5.structures, after: after.structures, notice: after.notice, latest: after.latest });
L.observe('Normal drag after the cancelled gestures at board cell ' + JSON.stringify(spot) + ': structures ' + before5.structures + ' before, ' + after.structures + ' after; newest "' + (after.latest ? after.latest.name : 'none') + '" at x ' + (after.latest ? after.latest.x : '?') + ', y ' + (after.latest ? after.latest.y : '?') + '; notice "' + after.notice + '".');
note('Normal drag still works', r.screenshot, { before: before5.structures, after: after.structures });

out.final = await board();
out.diagnostics = L.active.errors;
return out;
