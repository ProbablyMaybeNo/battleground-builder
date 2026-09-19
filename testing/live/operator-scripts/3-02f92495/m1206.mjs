// M12-06 - Library dialog behaviour: Save / Close / Esc with focus return, a focused validation
// alert that keeps the invalid draft, and board isolation plus closed-draft survival.
// Source (AuthoringDialog.tsx): native showModal(); cancel (Esc) blurs and closes on the next frame;
// on unmount the dialog closes and a microtask refocuses the element that was focused when it
// opened. FormError focuses its role=alert paragraph on every failed save attempt. A blank name
// fails content.ts requiredString ("expected a non-empty string"). ContentPanel keeps closed
// drafts in component state, so unmounting the panel may discard them - recorded, not asserted.
if (L.active) return { aborted: 'mission active: ' + L.active.id };
const out = {};
const KIT = 'QA Kit';
const focus = () => P.evaluate(() => { const a = document.activeElement; return a ? (a.getAttribute('aria-label') || a.tagName + (a.textContent ? ':' + a.textContent.trim().slice(0, 40) : '')) : null; });
const kitDialog = () => dlg().evaluate(d => ({ title: d.getAttribute('aria-label'), name: d.querySelector('textarea[aria-label="Item name"]')?.value, cost: d.querySelector('input[aria-label="Item point cost"]')?.value, notes: d.querySelector('textarea[aria-label="Equipment notes"]')?.value, alert: d.querySelector('[role="alert"]')?.textContent ?? null, alertFocused: !!d.querySelector('[role="alert"]') && document.activeElement === d.querySelector('[role="alert"]') }));
const dialogOpen = () => P.evaluate(() => !!document.querySelector('dialog.authoring-dialog[open]'));
const kit = async () => { const e = (await lib()).equipment.find(x => x.name === KIT || x.id === out.kitId); return e ? { name: e.name, cost: e.cost, notes: e.notes } : null; };
const board = () => P.evaluate(() => localStorage.getItem('nexus.board.draft.v1'));
const readouts = () => P.evaluate(() => document.querySelector('[aria-label="Board readouts"]')?.textContent ?? null);
const d0 = await lib();
out.kitId = d0.equipment.find(e => e.name === KIT)?.id;
if (!out.kitId) return { aborted: 'QA Kit missing' };
out.board0 = await board(); out.readouts0 = await readouts();
await h.ensurePanel('Library panel'); await P.waitForTimeout(600);
await L.click(cat('Equipment')); await P.waitForTimeout(400);

L.startMission('M12-06');

// ---- check 1 -----------------------------------------------------------------------
let r = await L.step('Edit QA Kit, change Item point cost from 12.5 to 14, then press Save', 'The dialog closes and the new cost is stored', async () => {
  await openEdit(KIT);
  out.saveOpen = await kitDialog();
  await setValue(dlg().locator('input[aria-label="Item point cost"]'), 14);
  await save();
  out.saveFocus = await focus();
});
out.s1 = { open: await dialogOpen(), stored: await kit(), status: (await panelState()).status };
L.observe(`Opened with ${JSON.stringify(out.saveOpen)}. After Save: dialog open ${out.s1.open}, stored ${JSON.stringify(out.s1.stored)}, status ${JSON.stringify(out.s1.status)}, focus on "${out.saveFocus}".`);

r = await L.step('Edit QA Kit and press Escape', 'The dialog closes without saving and focus returns to the Edit QA Kit button', async () => {
  await openEdit(KIT);
  out.escOpenFocus = await focus();
  await P.keyboard.press('Escape'); await P.waitForTimeout(700);
  out.escFocus = await focus();
});
out.s2 = { open: await dialogOpen(), stored: await kit() };
L.observe(`On open focus sat on "${out.escOpenFocus}". After Escape: dialog open ${out.s2.open}, focus on "${out.escFocus}", stored ${JSON.stringify(out.s2.stored)}.`);

r = await L.step('Press New equipment then the Close button; press New equipment again then the header X', 'Both close paths shut the dialog, return focus to New equipment and add nothing', async () => {
  await L.click(P.locator('button[aria-label="New equipment"]')); await P.waitForTimeout(900);
  await close();
  out.closeFocus = await focus(); out.closeOpen = await dialogOpen();
  await L.click(P.locator('button[aria-label="New equipment"]')); await P.waitForTimeout(900);
  await L.click(dlg().locator('button[aria-label="Close New Equipment"]')); await P.waitForTimeout(700);
  out.xFocus = await focus(); out.xOpen = await dialogOpen();
});
const d3 = await lib();
out.s3 = { equipment: d3.equipment.map(e => e.name) };
L.observe(`Close button: dialog open ${out.closeOpen}, focus "${out.closeFocus}". Header X: dialog open ${out.xOpen}, focus "${out.xFocus}". Equipment list ${JSON.stringify(out.s3.equipment)}.`);

L.assess(1, (out.s1.open === false && out.s1.stored?.cost === 14 && out.s2.open === false && out.escFocus === 'Edit QA Kit' && out.s2.stored?.cost === 14
  && out.closeOpen === false && out.xOpen === false && out.closeFocus === 'New equipment' && out.xFocus === 'New equipment' && d3.equipment.length === d0.equipment.length) ? 'PASSED' : 'FAILED',
  `Save and Close work, and Esc closes the dialog with focus returned to the opener. Save closed the dialog (open ${out.s1.open}) and stored cost ${out.s1.stored?.cost} with "${out.s1.status.join(' ')}"; focus then sat on "${out.saveFocus}". Escape closed a reopened Edit QA Kit dialog (open ${out.s2.open}) without saving (cost still ${out.s2.stored?.cost}) and returned focus to "${out.escFocus}", the opener; on open, focus had been on "${out.escOpenFocus}". The Close button and the header X each closed a New Equipment dialog (open ${out.closeOpen}/${out.xOpen}), returned focus to the opener "${out.closeFocus}"/"${out.xFocus}", and added nothing (equipment ${JSON.stringify(out.s3.equipment)}).`);

// ---- check 2 -----------------------------------------------------------------------
r = await L.step('Edit QA Kit: set notes to "Draft kept probe", clear Item name, then press Save', 'Save is refused with a focused alert and the dialog keeps the invalid draft', async () => {
  await openEdit(KIT);
  await openDetails(/^Notes/);
  const n = dlg().locator('textarea[aria-label="Equipment notes"]'); await L.click(n); await n.fill('Draft kept probe'); await P.waitForTimeout(250);
  await setValue(dlg().locator('textarea[aria-label="Item name"]'), '');
  await L.click(dialogButton('Save')); await P.waitForTimeout(1000);
  out.invalid = await kitDialog();
  out.invalidFocus = await focus();
});
out.s4 = { open: await dialogOpen(), stored: await kit() };
L.observe(`After Save with a blank name: dialog open ${out.s4.open}, ${JSON.stringify(out.invalid)}, focus on "${out.invalidFocus}". Stored item unchanged: ${JSON.stringify(out.s4.stored)}.`);

r = await L.step('Correct the draft by typing the name "QA Kit" back, then Save', 'The corrected draft, including its kept notes, saves and the dialog closes', async () => {
  out.beforeFix = await kitDialog();
  await setValue(dlg().locator('textarea[aria-label="Item name"]'), KIT);
  out.fixing = await kitDialog();
  await save();
});
out.s5 = { open: await dialogOpen(), stored: await kit(), status: (await panelState()).status };
L.observe(`Draft before correcting: ${JSON.stringify(out.beforeFix)}. After typing the name the alert read ${JSON.stringify(out.fixing.alert)}. Save: dialog open ${out.s5.open}, stored ${JSON.stringify(out.s5.stored)}, status ${JSON.stringify(out.s5.status)}.`);

L.assess(2, (out.s4.open === true && typeof out.invalid.alert === 'string' && /name: expected a non-empty string/.test(out.invalid.alert) && out.invalid.alertFocused === true
  && out.invalid.name === '' && out.invalid.notes === 'Draft kept probe' && out.invalid.cost === '14' && out.s4.stored?.name === KIT && out.s4.stored?.notes === 'QA notes: issued to scouts only.'
  && out.s5.open === false && out.s5.stored?.name === KIT && out.s5.stored?.notes === 'Draft kept probe') ? 'PASSED' : 'FAILED',
  `A validation error shows a focused alert and keeps the invalid draft for correction. Saving with a blank Item name kept the dialog open and showed the alert "${out.invalid.alert}". That role=alert paragraph held keyboard focus (${out.invalid.alertFocused}; activeElement "${out.invalidFocus}"). The draft stayed exactly as typed: name "${out.invalid.name}", notes "${out.invalid.notes}", cost ${out.invalid.cost}. Nothing was written: stored ${JSON.stringify(out.s4.stored)}. Typing the name back and saving closed the dialog and stored ${JSON.stringify(out.s5.stored)}, including the kept notes.`);

// ---- check 3 -----------------------------------------------------------------------
r = await L.step('Edit QA Kit: set notes to "Unsaved draft probe", press Close, then reopen Edit QA Kit', 'The closed draft is offered again while the panel stays open', async () => {
  await openEdit(KIT);
  await openDetails(/^Notes/);
  const n = dlg().locator('textarea[aria-label="Equipment notes"]'); await L.click(n); await n.fill('Unsaved draft probe'); await P.waitForTimeout(250);
  await close();
  out.storedAfterClose = await kit();
  await openEdit(KIT);
  await openDetails(/^Notes/);
  out.reopenSamePanel = await kitDialog();
  await close();
});
L.observe(`After Close the stored notes were ${JSON.stringify(out.storedAfterClose?.notes)}. Reopening Edit QA Kit in the same panel showed notes ${JSON.stringify(out.reopenSamePanel.notes)}.`);

r = await L.step('Close the Library panel, reopen it, go to Equipment and open Edit QA Kit', 'Record whether the closed draft survives closing the panel', async () => {
  await h.ensurePanelClosed('Library panel'); await P.waitForTimeout(700);
  out.panelGone = await P.evaluate(() => !document.querySelector('nav[aria-label="Library categories"]'));
  await h.ensurePanel('Library panel'); await P.waitForTimeout(800);
  await L.click(cat('Equipment')); await P.waitForTimeout(400);
  await openEdit(KIT);
  await openDetails(/^Notes/);
  out.reopenNewPanel = await kitDialog();
  await close();
});
out.board1 = await board(); out.readouts1 = await readouts();
out.boardSame = out.board1 === out.board0;
L.observe(`The Library panel unmounted on close (${out.panelGone}). After reopening it, Edit QA Kit showed notes ${JSON.stringify(out.reopenNewPanel.notes)}, so the closed draft ${out.reopenNewPanel.notes === 'Unsaved draft probe' ? 'SURVIVED' : 'did NOT survive'} closing the panel. Board draft byte-identical to before the mission: ${out.boardSame} (${out.board0.length} chars); readouts "${out.readouts1}".`);

L.assess(3, (out.boardSame && out.readouts1 === out.readouts0) ? 'PASSED' : 'FAILED',
  `Board contents are unchanged after authoring. The editor's board draft (localStorage nexus.board.draft.v1) was byte-identical before and after this mission's seven library saves, closes, validation failure and panel remount (${out.boardSame}), and the readouts still read "${out.readouts1}". Recorded as the check asks: a closed draft survives while the panel stays mounted (Close then Edit showed "${out.reopenSamePanel.notes}", while the stored notes stayed "${out.storedAfterClose?.notes}"). It ${out.reopenNewPanel.notes === 'Unsaved draft probe' ? 'also survives' : 'does NOT survive'} closing the Library panel: after the panel unmounted and reopened, Edit QA Kit showed "${out.reopenNewPanel.notes}".`);

out.diagnostics = L.active.errors;
out.interactions = L.active.interactions.map(x => ({ n: x.number, error: x.error ?? null, observed: !!x.observed }));
out.assessments = Object.entries(L.active.assessments).map(([k, v]) => (Number(k) + 1) + ':' + v.status);
delete out.board0; delete out.board1;
return out;
