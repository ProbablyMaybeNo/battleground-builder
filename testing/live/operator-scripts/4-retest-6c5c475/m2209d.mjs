if (!L.active || L.active.id !== 'M22-09') return { aborted: 'M22-09 not active' };
const coords = await import('file:///C:/Users/Admin/AppData/Local/Temp/claude/D--AI-Workstation-Battleground-builder/02f92495-899e-49be-a155-e4fc77b77c8d/scratchpad/retest/coords2.mjs?v=r1');
const out = {};
const visibleButton = async (re) => { const b = P.locator('button', { hasText: re }); for (let i = 0; i < await b.count(); i++) if (await b.nth(i).isVisible()) return b.nth(i); return null; };
const board = () => P.evaluate(() => { const b = JSON.parse(localStorage.getItem('nexus.board.draft.v1')); const bk = localStorage.getItem('nexus.battle.editor-backup.v1'); return { draft: b.name + ' ' + b.width + 'x' + b.depth + ' s' + b.structures.length, water: b.structures.filter(s => s.type === 'water').map(s => s.x + ',' + s.y), backup: bk ? JSON.parse(bk).name : null, readouts: document.querySelector('[aria-label="Board readouts"]')?.textContent }; });
L.observe('Harness note (disclosed): the setup-B deployment in interaction 7 used the 36×36 calibration, but the editor/setup board was the 18×18 "Summed roll-over" reference board, so units landed at wrong cells (7/8, "4 to check"); the Start refusal in interaction 9 ("Place every model… Bravo …: The model base overlaps blocked geometry.") is the harness\'s misplacement, NOT evidence about D9. Root of the board switch (recorded as a separate observation, outside D1–D15): after "Resume current setup" resumed the reference setup A, its 18×18 board became the editor draft with no editor backup, and "Back to board editor" left it there — the user\'s edited Outpost board (water moved to 31,23) is no longer in the draft. Setup B is redone below on the restored named save.');
await L.step('Recorded setup: "Back to board editor"; open the Board panel > "Board files" and press "Load browser save"', 'The 36 × 36 "Outpost / Sector 07" named save returns to the editor', async () => {
  out.before = await board();
  const back = await visibleButton(/^Back to board editor$/); if (back) { await L.click(back); await P.waitForTimeout(1000); }
  out.left = await board();
  await h.ensurePanel('Board panel'); await P.waitForTimeout(500);
  await openSummaryIn(bp(), 'Board files');
  out.load = await press(bp().locator('button', { hasText: /^Load browser save$/ })); await P.waitForTimeout(900);
  out.after = await board();
  await h.ensurePanelClosed('Board panel'); await P.waitForTimeout(400);
});
L.observe(`Before leaving: ${JSON.stringify(out.before)}. After Back to board editor: ${JSON.stringify(out.left)}. Load browser save ${out.load}: ${JSON.stringify(out.after)}.`);
if (!/36x36/.test(out.after.draft)) return { stop: 'board not restored', out };
if (!/CAMERA\s*TOP/.test(out.after.readouts || '')) return { stop: 'camera not top', out };
const res = await coords.calibrateVerified(P, [[8, 8], [18, 18], [26, 26]], 1);
out.cal = { ok: res.check?.ok, worst: res.check?.worstError };
if (res.cal) ctx.vars.cal = res.cal;
return out;
