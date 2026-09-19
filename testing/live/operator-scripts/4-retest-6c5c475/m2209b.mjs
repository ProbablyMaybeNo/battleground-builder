if (!L.active || L.active.id !== 'M22-09') return { aborted: 'M22-09 not active' };
const out = {};
const keys = () => P.evaluate(() => { const m = JSON.parse(localStorage.getItem('nexus.manual-mechanics.v1') || 'null'); return { saved: !!m, name: m?.system?.name ?? m?.name ?? null, revision: m?.system?.revision ?? m?.revision ?? null, savedFor: localStorage.getItem('nexus.manual-mechanics.setup') }; });
const nameIn = dlg().locator('input[aria-label="Package name"], textarea[aria-label="Package name"]');
out.pre = await h.probe(nameIn);
if (!out.pre.visible) return { aborted: 'package name hidden', out };
await L.step('Setup A: change "Package name" to "QA Retest system A" and press "Save system"', 'The system is saved for setup A', async () => {
  await setValue(nameIn, 'QA Retest system A');
  out.save = await press(dlg().locator('button', { hasText: /^Save system$/ })); await P.waitForTimeout(600);
  out.dialogOpen = await dlg().count();
  out.keys = await keys();
});
L.observe(`Save system ${out.save}; dialog open ${out.dialogOpen}; stored ${JSON.stringify(out.keys)}.`);
return out;
