if (L.active) return { aborted: 'mission active: ' + L.active.id };
const out = {};
const sig = () => P.evaluate(() => { const b = JSON.parse(localStorage.getItem('nexus.board.draft.v1') || 'null'); const k = localStorage.getItem('nexus.battle.editor-backup.v1'); const kb = k ? JSON.parse(k) : null; const s = (x) => x ? { name: x.name, size: x.width + 'x' + x.depth, s: x.structures.length, e: (x.elements || []).length, m: (x.markers || []).length } : null; return { draft: s(b), draftJson: b ? JSON.stringify({ n: b.name, w: b.width, d: b.depth, st: b.structures, el: b.elements, mk: b.markers }) : null, backup: s(kb), brand: document.querySelector('header small')?.textContent ?? null, headerName: document.querySelector('header')?.innerText?.split('\n').find(t => /Outpost|QA Retest|Summed/.test(t)) ?? null }; });
const leave = async () => { const back = P.locator('button', { hasText: /^Back to board editor$/ }); for (let i = 0; i < await back.count(); i++) if (await back.nth(i).isVisible()) { await L.click(back.nth(i)); await P.waitForTimeout(1000); return 'pressed'; } return 'not visible'; };
const rename = async (name) => { await h.ensurePanel('Board panel'); await P.waitForTimeout(400); const f = P.locator('aside[id^="workspace-panel-"] [aria-label="Board name"]'); if ((await f.count()) !== 1 || !(await f.isVisible())) return 'field count ' + (await f.count()); await setValue(f, name); await P.waitForTimeout(600); return 'renamed'; };
const openBattlePanel = async () => { await h.ensurePanel('Battle panel'); await P.waitForTimeout(600); };
const strip = (x) => ({ ...x, draftJson: undefined });
let pre = await sig();
if (pre.draft?.size !== '36x36') {
  // Recovery: the D16 regression left the 18x18 reference board in the editor; restore the named 36x36 save first.
  await h.ensurePanel('Board panel'); await P.waitForTimeout(500); await openSummaryIn(bp(), 'Board files');
  await press(bp().locator('button', { hasText: /^Load browser save$/ })); await P.waitForTimeout(900);
  await h.ensurePanelClosed('Board panel'); await P.waitForTimeout(250);
  pre = await sig();
}
if (pre.brand !== 'BOARD EDITOR' || pre.draft?.size !== '36x36') return { aborted: 'precondition', pre: strip(pre) };
L.startMission('M25-03');
await L.step('Recorded setup: leave any active setup and reload the page so a pending backup is restored and cleared', 'A clean editor state', async () => {
  const back = P.locator('button', { hasText: /^Back to board editor$/ });
  for (let i = 0; i < await back.count(); i++) if (await back.nth(i).isVisible()) { await L.click(back.nth(i)); await P.waitForTimeout(1200); break; }
  await P.reload({ waitUntil: 'load' }); await P.waitForTimeout(3000);
  out.clean = strip(await sig());
});
L.observe(`Clean state: ${JSON.stringify(out.clean)}.`);
await L.step('Recorded setup: in the Board panel rename the editor board "QA D10 g4 reference" and record it as R', 'A distinctive editor board R, with no editor backup pending', async () => {
  out.rename = await rename('QA D10 g4 reference'); const s = await sig(); out.R = strip(s); out.RJson = s.draftJson;
});
L.observe(`Rename ${out.rename}. R = ${JSON.stringify(out.R)}.`);
if (out.R.draft?.name !== 'QA D10 g4 reference' || out.R.backup) return { stop: 'R not set', out };
// ---- check 3: normal path ----
const c3 = {};
await L.step('Check 3a: load the Summed roll-over reference battle (a different 18 × 18 board), read the editor draft and backup, then press "Back to board editor"', 'Leaving restores R exactly and removes the backup', async () => {
  await openBattlePanel(); c3.load = await loadRef('Summed roll-over'); c3.inBattle = strip(await sig());
  c3.leave = await leave(); const s = await sig(); c3.after = strip(s); c3.exact = s.draftJson === out.RJson;
});
L.observe(`Load ${c3.load?.load} (${c3.load?.brand}); during battle ${JSON.stringify(c3.inBattle)}. Leave ${c3.leave}: ${JSON.stringify(c3.after)}; identical to R: ${c3.exact}.`);
await L.step('Check 3b: rename the board "QA D10 g4 edited"; load the reference battle; press "Back to board editor"', 'The edit survives the round trip', async () => {
  c3.rename = await rename('QA D10 g4 edited'); const e = await sig(); c3.edited = strip(e); c3.editedJson = e.draftJson;
  await openBattlePanel(); c3.load2 = await loadRef('Summed roll-over');
  c3.leave2 = await leave(); const s = await sig(); c3.after2 = strip(s); c3.survived = s.draftJson === c3.editedJson;
});
L.observe(`Rename ${c3.rename}: ${JSON.stringify(c3.edited)}. Round trip: leave ${c3.leave2}: ${JSON.stringify(c3.after2)}; edit survived: ${c3.survived}.`);
// ---- check 1: reload mid-battle ----
const c1 = { RJson: c3.editedJson };
await L.step('Check 1: load the reference battle, reload the page mid-battle, then read the editor board, the header and the backup key', 'After the reload the editor shows the pre-battle board ("QA D10 g4 edited"), or a prompt explaining it can be restored', async () => {
  await openBattlePanel(); c1.load = await loadRef('Summed roll-over'); c1.inBattle = strip(await sig());
  await P.reload({ waitUntil: 'load' }); await P.waitForTimeout(3000);
  const s = await sig(); c1.afterReload = strip(s); c1.matches = s.draftJson === c1.RJson;
  c1.prompt = await P.evaluate(() => [...document.querySelectorAll('[role="alert"], [role="alertdialog"], dialog[open]')].map(e => e.textContent.trim().slice(0, 120)));
  c1.status = await P.evaluate(() => document.querySelector('.status-notice')?.textContent ?? null);
});
L.observe(`Load ${c1.load?.load}; during battle ${JSON.stringify(c1.inBattle)}. After reload: ${JSON.stringify(c1.afterReload)}; identical to the pre-battle board: ${c1.matches}; prompts ${JSON.stringify(c1.prompt)}; status bar ${JSON.stringify(c1.status)}.`);
// ---- check 2: edit after the reload survives ----
const c2 = {};
await L.step('Check 2: after the reload, rename the board "QA D10 g4 after-reload edit"; load the reference battle; press "Back to board editor"', 'The after-reload edit survives the round trip (not replaced by a stale backup)', async () => {
  c2.rename = await rename('QA D10 g4 after-reload edit'); const e = await sig(); c2.edited = strip(e); c2.editedJson = e.draftJson;
  await openBattlePanel(); c2.load = await loadRef('Summed roll-over'); c2.inBattle = strip(await sig());
  c2.leave = await leave(); const s = await sig(); c2.after = strip(s); c2.survived = s.draftJson === c2.editedJson;
});
L.observe(`Rename ${c2.rename}: ${JSON.stringify(c2.edited)}. Load ${c2.load?.load}; during ${JSON.stringify(c2.inBattle)}. Leave ${c2.leave}: ${JSON.stringify(c2.after)}; edit survived: ${c2.survived}.`);
out.c1 = c1; out.c2 = c2; out.c3 = c3; delete out.RJson; delete c1.RJson; delete c3.editedJson; delete c2.editedJson;
out.errors = L.active.errors;
return out;
