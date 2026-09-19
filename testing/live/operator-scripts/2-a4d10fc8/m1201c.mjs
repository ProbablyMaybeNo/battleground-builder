const L = ctx.live, P = ctx.live.page;
if (!L.active || L.active.id !== 'M12-01') return { aborted: 'M12-01 not active' };
const NAME = 'QA Ranger', out = {};
const dlg = () => P.locator('dialog.authoring-dialog[open]');
const dialogButton = (text) => dlg().locator('.button-pair').filter({ has: P.locator('button', { hasText: /^Close$/ }) }).locator('button', { hasText: new RegExp('^' + text + '$') });
const stored = await P.evaluate(async (name) => new Promise((resolve) => { const req = indexedDB.open('nexus.content.v1'); req.onsuccess = () => { const db = req.result; const g = db.transaction('content').objectStore('content').get('library'); g.onsuccess = () => { db.close(); resolve(g.result.document.profiles.find(p => p.name === name).baseDiameter); }; }; }), NAME);
let r = await L.step('Reopen Edit QA Ranger and scroll Token appearance > Base diameter into view', 'The field shows the value that was saved for a typed 1.4', async () => {
  await L.click(P.locator(`button[aria-label="Edit ${NAME}"]`)); await P.waitForTimeout(800);
  const token = dlg().locator('details').filter({ has: P.locator('summary', { hasText: /^Token appearance$/ }) });
  if (!(await token.evaluate(el => el.open))) { await L.click(token.locator('summary')); await P.waitForTimeout(300); }
  const f = dlg().locator('input[aria-label="Base diameter"]');
  await f.scrollIntoViewIfNeeded(); const box = await f.boundingBox(); if (box) await P.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 12 });
  out.field = await f.inputValue();
});
L.observe('Reopened Edit QA Ranger: the Base diameter field reads "' + out.field + '", and the stored baseDiameter is ' + stored + '. The value typed in the previous interaction was "1.4".');
L.assess(2, 'FAILED', 'RE-ASSESSED, disclosed. First scoring: FAILED only because the operator typed an off-step 1.25 into the step-0.1 Base diameter field, which correctly rounds to 1.3; that was an operator test-value error. A confirming interaction then typed the on-step value 1.4, which exposed a real defect, 🔴 CONFIRMED after ruling out the harness. The field displayed "1.4000000000000001", and the profile was saved with baseDiameter ' + stored + ', not 1.4. Reopening Edit shows "' + out.field + '" in the field, as the screenshot shows. Cause, verified: NumberField commits Math.round(n / step) * step, and in IEEE-754 doubles 14 * 0.1 = 1.4000000000000001. The harness typed exactly "1.4". A direct JS check of the same expression gives 0.3 -> 0.30000000000000004, 0.7 -> 0.7000000000000001 and 2.3 -> 2.3000000000000003, while 1.5, 2.5 and 1.1 are exact, so every step-0.1 field shows and stores floating-point noise for many ordinary values. The rest of check 2 behaved as written. Rectangle width 2, depth 1.5, silhouette 2.5, facing 90 and colour #ff8800 saved exactly. Facing is limited to 0-359 (400 settled on 359, -5 on 0). Switching back to Circle removed the Base depth field and cleared baseDepth. Severity: low, cosmetic plus stored-precision noise; no crash and no data loss.');
r = await L.step('Close the Edit Unit dialog without changes', 'The dialog closes', async () => { await L.click(dialogButton('Close')); await P.waitForTimeout(600); });
out.dialogOpen = await P.locator('dialog.authoring-dialog[open]').count();
L.observe('Closed the dialog without saving: dialogs open ' + out.dialogOpen + '.');
out.assessments = Object.entries(L.active.assessments).map(([k, v]) => (Number(k) + 1) + ':' + v.status);
out.interactions = L.active.interactions.length; out.errors = L.active.errors; out.stored = stored;
return out;
