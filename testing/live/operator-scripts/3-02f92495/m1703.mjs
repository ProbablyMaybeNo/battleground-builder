// M17-03 - Editor board safety around battles (S7). Source: state/combat.ts open() -> backupEditor() (writes
// nexus.battle.editor-backup.v1 only if absent) + load battle board into the editor; leave() restores the backup and
// removes it. A reload mid-battle leaves the backup in place while the editor draft holds the battle board.
if (L.active) return { aborted: 'mission active: ' + L.active.id };
const out = {};
const sig = () => P.evaluate(() => { const b = JSON.parse(localStorage.getItem('nexus.board.draft.v1') || 'null'); const k = localStorage.getItem('nexus.battle.editor-backup.v1'); const kb = k ? JSON.parse(k) : null; const s = (x) => x ? { name: x.name, size: x.width + 'x' + x.depth, s: x.structures.length, e: (x.elements || []).length, m: (x.markers || []).length } : null; return { draft: s(b), draftJson: b ? JSON.stringify({ n: b.name, w: b.width, d: b.depth, st: b.structures, el: b.elements, mk: b.markers }) : null, backup: s(kb), brand: document.querySelector('header small')?.textContent ?? null, sector: document.querySelector('header')?.textContent?.match(/SECTOR (.*?)Select/)?.[1] ?? null }; });
const leave = async () => { const back = P.locator('button', { hasText: /^Back to board editor$/ }); for (let i = 0; i < await back.count(); i++) if (await back.nth(i).isVisible()) { await L.click(back.nth(i)); await P.waitForTimeout(1000); return 'pressed'; } return 'not visible'; };
const rename = async (name) => { await h.ensurePanel('Board panel'); await P.waitForTimeout(400); const f = P.locator('aside[id^="workspace-panel-"] [aria-label="Board name"]'); if ((await f.count()) !== 1 || !(await f.isVisible())) return 'field count ' + (await f.count()); await setValue(f, name); await P.waitForTimeout(600); return 'renamed'; };
const openBattlePanel = async () => { await h.ensurePanel('Battle panel'); await P.waitForTimeout(600); };
const strip = (x) => ({ ...x, draftJson: undefined });
const pre = await P.evaluate(() => document.querySelector('header small')?.textContent);
if (pre !== 'LIVE BATTLE') return { aborted: 'precondition', pre };

L.startMission('M17-03');

let r = await L.step('Recorded setup: "Back to board editor" (leave the template battle); in the Board panel rename the board "QA M17-03 reference" to make it distinctive; record the editor board as the reference', 'The distinctive editor board is in place and no editor backup is pending', async () => {
  out.leave0 = await leave(); out.afterLeave = strip(await sig());
  out.rename = await rename('QA M17-03 reference');
  const s = await sig(); out.ref = strip(s); out.refJson = s.draftJson;
});
L.observe(`Leave ${out.leave0}: ${JSON.stringify(out.afterLeave)}. Rename ${out.rename}. Reference: ${JSON.stringify(out.ref)}.`);
if (out.rename !== 'renamed' || out.ref?.draft?.name !== 'QA M17-03 reference') return { stop: 'reference not set', out };

const c1 = {};
r = await L.step('Load the Summed roll-over reference battle (a different 18x18 board) from Demos and saved battles > Portable saves and recovery > Reference battles; read the editor board; then "Back to board editor"', 'Leaving restores the distinctive editor board exactly', async () => {
  await openBattlePanel(); c1.load = await loadRef('Summed roll-over'); c1.inBattle = strip(await sig());
  c1.leave = await leave(); const s = await sig(); c1.after = strip(s); c1.exact = s.draftJson === out.refJson;
});
L.observe(`Load ${JSON.stringify(c1.load)}; during battle ${JSON.stringify(c1.inBattle)}. Leave ${c1.leave}: ${JSON.stringify(c1.after)}; editor board identical to the reference: ${c1.exact}.`);

const c2 = {};
r = await L.step('Load the Summed roll-over reference battle again; reload the page mid-battle; read the editor board and backup; then re-enter a battle by loading the reference battle again and press "Back to board editor"', 'Record whether the editor board after reload and after leaving matches the pre-battle reference', async () => {
  await openBattlePanel(); c2.load = await loadRef('Summed roll-over'); c2.inBattle = strip(await sig());
  await P.reload({ waitUntil: 'load' }); await P.waitForTimeout(2500);
  const s1 = await sig(); c2.afterReload = strip(s1); c2.reloadMatches = s1.draftJson === out.refJson;
  await openBattlePanel(); c2.reload2 = await loadRef('Summed roll-over'); c2.reentered = strip(await sig());
  c2.leave = await leave(); const s2 = await sig(); c2.after = strip(s2); c2.leaveMatches = s2.draftJson === out.refJson;
});
L.observe(`Load ${JSON.stringify(c2.load)}; during ${JSON.stringify(c2.inBattle)}. After reload: ${JSON.stringify(c2.afterReload)}; matches reference ${c2.reloadMatches}. Re-entered ${JSON.stringify(c2.reentered)}; leave ${c2.leave}: ${JSON.stringify(c2.after)}; matches reference ${c2.leaveMatches}.`);

const c3 = {};
r = await L.step('Back in the editor, rename the board "QA M17-03 edited"; load the Summed roll-over reference battle and press "Back to board editor"; read the board', 'Record whether the edit survives a battle round trip', async () => {
  c3.rename = await rename('QA M17-03 edited'); const e = await sig(); c3.edited = strip(e); c3.editedJson = e.draftJson;
  await openBattlePanel(); c3.load = await loadRef('Summed roll-over'); c3.inBattle = strip(await sig());
  c3.leave = await leave(); const s = await sig(); c3.after = strip(s); c3.survived = s.draftJson === c3.editedJson;
});
L.observe(`Rename ${c3.rename}: ${JSON.stringify(c3.edited)}. Load ${JSON.stringify(c3.load)}; during ${JSON.stringify(c3.inBattle)}. Leave ${c3.leave}: ${JSON.stringify(c3.after)}; edit survived ${c3.survived}.`);

const c4 = {};
r = await L.step('S7 probe: load the Summed roll-over reference battle; reload mid-battle; in the editor (as shown after the reload) rename the board "QA M17-03 after-reload edit"; load the reference battle again and press "Back to board editor"; read the board', 'Record whether an edit made after a mid-battle reload survives the next battle round trip', async () => {
  await openBattlePanel(); c4.load = await loadRef('Summed roll-over');
  await P.reload({ waitUntil: 'load' }); await P.waitForTimeout(2500);
  c4.afterReload = strip(await sig());
  c4.rename = await rename('QA M17-03 after-reload edit'); const e = await sig(); c4.edited = strip(e); c4.editedJson = e.draftJson;
  await openBattlePanel(); c4.load2 = await loadRef('Summed roll-over'); c4.inBattle = strip(await sig());
  c4.leave = await leave(); const s = await sig(); c4.after = strip(s); c4.survived = s.draftJson === c4.editedJson; c4.backToC3 = s.draftJson === c3.editedJson;
});
L.observe(`Load ${JSON.stringify(c4.load)}. After reload ${JSON.stringify(c4.afterReload)}. Rename ${c4.rename}: ${JSON.stringify(c4.edited)}. Re-entered ${JSON.stringify(c4.inBattle)}; leave ${c4.leave}: ${JSON.stringify(c4.after)}; after-reload edit survived ${c4.survived}; board equals the pre-reload "QA M17-03 edited" board ${c4.backToC3}.`);

out.c1 = c1; out.c2 = c2; out.c3 = { ...c3, editedJson: undefined }; out.c4 = { ...c4, editedJson: undefined }; out.refJson = undefined;
out.diagnostics = L.active.errors;
out.interactions = L.active.interactions.map(x => ({ n: x.number, error: x.error ?? null }));
return out;
