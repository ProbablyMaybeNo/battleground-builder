const L = ctx.live, P = ctx.live.page, h = ctx.h;
if (!L.active || L.active.id !== 'M22-01A') return { aborted: 'M22-01A not active' };
const dlg = () => P.locator('dialog.authoring-dialog[open]');
const btn = (t) => dlg().locator('.button-pair button', { hasText: new RegExp('^' + t + '$') });
const stored = () => P.evaluate(async () => new Promise((resolve) => { const req = indexedDB.open('nexus.content.v1'); req.onsuccess = () => { const db = req.result; const g = db.transaction('content').objectStore('content').get('library'); g.onsuccess = () => { db.close(); resolve(g.result.document.profiles.find(p => p.name === 'Alpha Scout').baseDiameter); }; }; }));
const openToken = async () => { const d = dlg().locator('details').filter({ has: P.locator('summary', { hasText: /^Token appearance$/ }) }); if (!(await d.evaluate(el => el.open))) { await L.click(d.locator('summary')); await P.waitForTimeout(300); } };
const field = () => dlg().locator('input[aria-label="Base diameter"]');
const results = [];
for (const v of ['1.4', '0.3', '0.7', '2.3', '1.25']) {
  if (await dlg().count() !== 1) { await L.step('Press "Edit Alpha Scout" to reopen the dialog', 'The Edit Unit dialog opens', async () => { await L.click(P.locator('button[aria-label="Edit Alpha Scout"]')); await P.waitForTimeout(900); }); L.observe('Reopened Edit Unit for Alpha Scout.'); }
  const r = { typed: v };
  await L.step(`Token appearance > Base diameter: select the field, type "${v}" key by key, press Tab, then press Save`, `The field commits and Save stores the value`, async () => {
    await openToken();
    const f = field(); await L.click(f); await P.keyboard.press('Control+A'); await P.keyboard.type(v, { delay: 60 }); await P.keyboard.press('Tab'); await P.waitForTimeout(400);
    r.afterTab = await f.inputValue();
    await L.click(btn('Save')); await P.waitForTimeout(1100);
  });
  r.dialogOpenAfterSave = await dlg().count();
  r.stored = await stored();
  L.observe(`Typed "${v}". After Tab the field read "${r.afterTab}". Save closed the dialog (open dialogs ${r.dialogOpenAfterSave}); stored baseDiameter = ${JSON.stringify(r.stored)}.`);
  await L.step('Press "Edit Alpha Scout" and read Token appearance > Base diameter', 'The field shows the saved value', async () => {
    await L.click(P.locator('button[aria-label="Edit Alpha Scout"]')); await P.waitForTimeout(900); await openToken();
    const f = field(); await f.scrollIntoViewIfNeeded(); const box = await f.boundingBox(); if (box) await P.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 10 });
    r.reopened = await f.inputValue();
  });
  L.observe(`Reopened Edit Unit: Base diameter reads "${r.reopened}" (stored ${JSON.stringify(r.stored)}).`);
  results.push(r);
}
return { results, errors: L.active.errors };
