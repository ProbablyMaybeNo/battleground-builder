// M12-01 continuation: the first check-2 predicate expected a typed 1.25 to store as 1.25,
// but "Base diameter" is a step-0.1 NumberField, which rounds on commit (1.25 -> 1.3). That
// was an off-step test value (operator error). One confirming interaction evidences the
// field's rounding and an on-step circle diameter save, then check 2 is re-assessed on its
// wording with the correction disclosed.
const L = ctx.live, P = ctx.live.page;
if (!L.active || L.active.id !== 'M12-01') return { aborted: 'M12-01 not active' };
const NAME = 'QA Ranger', out = {};
const lib = () => P.evaluate(async () => new Promise((resolve) => { const req = indexedDB.open('nexus.content.v1'); req.onsuccess = () => { const db = req.result; const g = db.transaction('content').objectStore('content').get('library'); g.onsuccess = () => { db.close(); resolve(g.result.document); }; }; }));
const dlg = () => P.locator('dialog.authoring-dialog[open]');
const dialogButton = (text) => dlg().locator('.button-pair').filter({ has: P.locator('button', { hasText: /^Close$/ }) }).locator('button', { hasText: new RegExp('^' + text + '$') });
const fieldValue = (label) => dlg().locator(`[aria-label="${label}"]`).inputValue().catch(() => null);
const probes = { edit: await P.locator(`button[aria-label="Edit ${NAME}"]`).count() };
if (probes.edit !== 1) return { aborted: 'edit button missing', probes };
const before = (await lib()).profiles.find(p => p.name === NAME);
const r = await L.step('Edit QA Ranger: type 1.25 into Base diameter and read the field, then type 1.4 and Save', 'The step-0.1 field rounds 1.25 to 1.3; an on-step 1.4 saves exactly with no depth', async () => {
  await L.click(P.locator(`button[aria-label="Edit ${NAME}"]`)); await P.waitForTimeout(800);
  const token = dlg().locator('details').filter({ has: P.locator('summary', { hasText: /^Token appearance$/ }) });
  if (!(await token.evaluate(el => el.open))) { await L.click(token.locator('summary')); await P.waitForTimeout(300); }
  out.shape = await fieldValue('Base shape');
  out.step = await dlg().locator('input[aria-label="Base diameter"]').getAttribute('step');
  const f = dlg().locator('input[aria-label="Base diameter"]');
  await L.click(f); await f.fill('1.25'); await P.keyboard.press('Tab'); await P.waitForTimeout(400);
  out.after125 = await fieldValue('Base diameter');
  await L.click(f); await f.fill('1.4'); await P.keyboard.press('Tab'); await P.waitForTimeout(400);
  out.after14 = await fieldValue('Base diameter');
  out.depthField = await dlg().locator('input[aria-label="Base depth"]').count();
  await L.click(dialogButton('Save')); await P.waitForTimeout(1000);
});
const after = (await lib()).profiles.find(p => p.name === NAME);
out.stored = after && { baseShape: after.baseShape, baseDiameter: after.baseDiameter, hasDepth: Object.prototype.hasOwnProperty.call(after, 'baseDepth') };
out.dialogOpen = await P.locator('dialog.authoring-dialog[open]').count();
L.observe('Base shape "' + out.shape + '"; Base diameter declares step ' + out.step + '. Typing 1.25 settled the field on "' + out.after125 + '" (rounded to the step); typing 1.4 settled on "' + out.after14 + '"; Base depth fields present: ' + out.depthField + '. After Save (dialog open ' + out.dialogOpen + ') the stored profile is ' + JSON.stringify(out.stored) + ' (before this edit: diameter ' + (before && before.baseDiameter) + ').');
const ok = out.after125 === '1.3' && out.after14 === '1.4' && out.stored && out.stored.baseShape === 'circle' && out.stored.baseDiameter === 1.4 && !out.stored.hasDepth && out.depthField === 0 && out.step === '0.1';
L.assess(2, ok ? 'PASSED' : 'FAILED', 'RE-ASSESSED, disclosed: this check was first scored FAILED only because the operator typed 1.25 into Base diameter and the predicate expected 1.25 to be stored. The field declares step ' + out.step + ', and NumberField rounds to its step on commit, so 1.25 became 1.3. That is an off-step test value, not an app fault, and every other clause had already passed. The first assessment stays in the event log. On the check\'s wording: Rectangle width 2 and depth 1.5, silhouette 2.5, facing 90 and colour #ff8800 saved exactly. Facing is limited to 0-359 (400 settled on 359, -5 on 0). Switching back to Circle removed the Base depth field and saved with baseDepth cleared. In this confirming interaction the circle diameter field showed "' + out.after125 + '" for a typed 1.25 and "' + out.after14 + '" for 1.4, and saved ' + JSON.stringify(out.stored) + ': the on-step circle diameter stored exactly, with still no depth.');
out.assessments = Object.entries(L.active.assessments).map(([k, v]) => (Number(k) + 1) + ':' + v.status);
out.interactions = L.active.interactions.length;
out.errors = L.active.errors;
return out;
