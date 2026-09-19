if (L.active) return { aborted: 'active' };
const out = { mech0: (await mechanics()).map(m => m.name), runs0: (await runs()).length };
await h.ensurePanel('Mechanics panel'); await P.waitForTimeout(700);
const probes = {
  utilities: await h.probe(mechPanel().locator('details.mechanics-utilities > summary')),
  newMech: await h.probe(mechPanel().locator('button', { hasText: /New mechanic/ })),
};
out.state0 = await mechState();
await L.click(mechPanel().locator('details.mechanics-utilities > summary')); await P.waitForTimeout(300);
probes.checkBoard = await h.probe(mechPanel().locator('button', { hasText: /^Check current board$/ }));
await L.click(mechPanel().locator('button', { hasText: /New mechanic/ })); await P.waitForTimeout(900);
out.dialog = await mechState();
for (const v of ['Definition', 'Advanced', 'Test']) probes['view' + v] = await h.probe(mview(v));
probes.name = await h.probe(mdlg().locator('textarea[aria-label="Mechanic name"]'));
probes.sides = await h.probe(mdlg().locator('input[aria-label="Die sides"]'));
probes.headerX = await h.probe(mdlg().locator('button[aria-label="Close New mechanic"]'));
out.defaults = await mdlg().evaluate(d => ({ name: d.querySelector('textarea[aria-label="Mechanic name"]')?.value, sides: d.querySelector('input[aria-label="Die sides"]')?.value, count: d.querySelector('input[aria-label="Dice count"]')?.value, mode: d.querySelector('select[aria-label="Combine dice"]')?.value, goal: d.querySelector('select[aria-label="Goal"]')?.value }));
await L.click(mdlg().locator('button[aria-label="Close New mechanic"]')); await P.waitForTimeout(600);
out.afterClose = await mechState();
await h.ensurePanelClosed('Mechanics panel'); await P.waitForTimeout(600);
out.unmounted = await P.evaluate(() => !document.querySelector('section[aria-label="Mechanics library"]'));
await h.ensurePanel('Mechanics panel'); await P.waitForTimeout(700);
out.afterRemount = await mechState();
await h.ensurePanelClosed('Mechanics panel'); await P.waitForTimeout(500);
out.probes = probes; out.bad = Object.entries(probes).filter(([, v]) => v.count !== 1 || !v.visible).map(([k]) => k);
out.mechUnchanged = (await mechanics()).length === out.mech0.length;
return out;
