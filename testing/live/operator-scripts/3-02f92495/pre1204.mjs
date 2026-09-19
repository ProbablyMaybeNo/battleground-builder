if (L.active) return { aborted: 'mission active: ' + L.active.id };
const d0 = await lib();
const rifle = d0.equipment.find(e => e.name === 'Training rifle');
const out = { rifleWeapon: rifle?.weapon ?? null, usedBy: d0.profiles.filter(p => (p.loadout || []).some(x => x.equipmentId === rifle?.id)).map(p => p.name) };
await h.ensurePanel('Library panel'); await P.waitForTimeout(500);
await L.click(cat('Equipment')); await P.waitForTimeout(400);
await L.click(P.locator('button[aria-label="New equipment"]')); await P.waitForTimeout(900);
out.draftStart = await dlg().evaluate(d => ({ name: d.querySelector('textarea[aria-label="Item name"]')?.value, kind: d.querySelector('select[aria-label="Catalog kind"]')?.value }));
await dlg().locator('select[aria-label="Catalog kind"]').selectOption('weapon'); await P.waitForTimeout(300);
const probes = { configure: await h.probe(dlg().locator('button', { hasText: /^Configure weapon$/ })) };
await L.click(dlg().locator('button', { hasText: /^Configure weapon$/ })); await P.waitForTimeout(400);
const q = (sel) => h.probe(dlg().locator(sel));
Object.assign(probes, {
  check: await q('select[aria-label="Saved attack check"]'), band1Name: await q('textarea[aria-label="Range band 1 name"]'),
  band1Min: await q('input[aria-label="Range band 1 minimum"]'), band1Max: await q('input[aria-label="Range band 1 maximum"]'), band1Mod: await q('input[aria-label="Range band 1 modifier"]'),
  removeEffective: await q('button[aria-label="Remove range band Effective"]'), addBand: await h.probe(dlg().locator('button', { hasText: /^Add range band$/ })),
  damage: await q('input[aria-label="Damage"]'), penetration: await q('input[aria-label="Penetration"]'), ammo: await q('input[aria-label="Ammunition"]'),
  unlimited: await q('input[aria-label="Unlimited ammunition"]'), shape: await q('select[aria-label="Target shape"]'),
});
out.checkOptions = await dlg().locator('select[aria-label="Saved attack check"] option').evaluateAll(o => o.map(x => x.value.slice(0, 12) + '=' + x.textContent));
out.removeDisabledWithOneBand = await dlg().locator('button[aria-label="Remove range band Effective"]').isDisabled();
out.defaults = await dlg().evaluate(d => ({ unlimited: d.querySelector('input[aria-label="Unlimited ammunition"]')?.checked, ammo: d.querySelector('input[aria-label="Ammunition"]')?.value, shape: d.querySelector('select[aria-label="Target shape"]')?.value, sizeFields: [...d.querySelectorAll('section[aria-label="Weapon configuration"] input')].map(i => i.getAttribute('aria-label')) }));
out.shapes = {};
for (const shape of ['circle', 'cone', 'line', 'single']) {
  await dlg().locator('select[aria-label="Target shape"]').selectOption(shape); await P.waitForTimeout(300);
  out.shapes[shape] = await dlg().evaluate(d => [...d.querySelectorAll('section[aria-label="Weapon configuration"] input[type=number]')].map(i => i.getAttribute('aria-label') + '=' + i.value).filter(x => !/^Range band|^Damage|^Penetration|^Ammunition/.test(x)));
}
await close();
await h.ensurePanelClosed('Library panel'); await P.waitForTimeout(600);
out.panelMounted = await P.evaluate(() => !!document.querySelector('nav[aria-label="Library categories"]'));
out.probes = probes;
out.bad = Object.entries(probes).filter(([, v]) => v.count !== 1 || !v.visible).map(([k]) => k);
out.unchanged = JSON.stringify(await lib()) === JSON.stringify(d0);
return out;
