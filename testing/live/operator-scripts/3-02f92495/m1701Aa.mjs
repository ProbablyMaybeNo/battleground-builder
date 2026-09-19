// M17-01A part A - restore the campaign board (the editor draft currently holds the 18x18 "Summed roll-over" reference
// board with no editor backup), Top down camera; then hover-only calibration (no app state change).
if (L.active) return { aborted: 'mission active: ' + L.active.id };
const coords = await import('file:///C:/Users/Admin/AppData/Local/Temp/claude/D--AI-Workstation-Battleground-builder/02f92495-899e-49be-a155-e4fc77b77c8d/scratchpad/coords2.mjs?v=1402');
const out = {};
const board = () => P.evaluate(() => { const b = JSON.parse(localStorage.getItem('nexus.board.draft.v1') || 'null'); return b ? { name: b.name, size: b.width + 'x' + b.depth, structures: b.structures.length, elements: (b.elements || []).length, markers: (b.markers || []).length } : null; });
L.startMission('M17-01A');
const r = await L.step('Recorded setup: Back to board editor (leaving the reference battle setup); the editor board is the 18x18 "Summed roll-over" reference board with no editor backup, so open the Board panel > "Board files" > "Load browser save" to restore the campaign board ("Untitled sector", 36x36); Camera panel > "Top down"', 'The campaign board is back in the editor, viewed from the top', async () => {
  const back = P.locator('button', { hasText: /^Back to board editor$/ });
  for (let i = 0; i < await back.count(); i++) if (await back.nth(i).isVisible()) { await L.click(back.nth(i)); await P.waitForTimeout(900); break; }
  out.before = { brand: await P.evaluate(() => document.querySelector('header small')?.textContent), board: await board() };
  await h.ensurePanel('Board panel'); await P.waitForTimeout(500);
  await openSummaryIn(P.locator('aside[id^="workspace-panel-"]'), 'Board files');
  out.load = await press(P.locator('aside[id^="workspace-panel-"] button', { hasText: /^Load browser save$/ })); await P.waitForTimeout(800);
  out.after = { board: await board(), notice: await P.evaluate(() => document.querySelector('.status-notice')?.textContent ?? null) };
  await h.ensurePanel('Camera panel'); await P.waitForTimeout(400);
  out.top = await press(P.getByRole('button', { name: 'Top down', exact: true })); await P.waitForTimeout(1200);
  await h.ensurePanelClosed('Camera panel'); await P.waitForTimeout(400);
  out.readouts = await P.evaluate(() => document.querySelector('[aria-label="Board readouts"]')?.textContent);
});
L.observe(`Before ${JSON.stringify(out.before)}. Load browser save ${out.load}: ${JSON.stringify(out.after)}. Top down ${out.top}; readouts "${out.readouts}".`);
if (!/CAMERA\s*TOP/.test(out.readouts || '') || out.after?.board?.size !== '36x36') return { stop: 'board or camera not ready', out };
const res = await coords.calibrateVerified(P, [[8, 8], [18, 18], [26, 26]], 1);
out.cal = { ok: res.check.ok, worst: res.check.worstError };
if (res.cal) { const old = ctx.vars.cal14; out.sameAsBefore = old ? ['xCoef', 'yCoef'].every(k => old[k].every((v, i) => Math.abs(v - res.cal[k][i]) < 1e-3)) : null; ctx.vars.cal14 = res.cal; }
return out;
