// Pre-flight for M12-03 (no mission started). Verifies the precondition and every locator.
if (L.active) return { aborted: 'mission active: ' + L.active.id };
const d0 = await lib();
const out = {
  stats: d0.stats.map(s => s.name),
  equipment: (d0.equipment || []).map(e => e.name + ':' + e.kind),
  copyLoadout: (d0.profiles.find(p => p.name === 'QA Ranger Copy')?.loadout || []).map(x => (d0.equipment.find(e => e.id === x.equipmentId)?.name ?? '?') + ' x' + x.quantity),
  profiles: d0.profiles.length,
};
await h.ensurePanel('Library panel'); await P.waitForTimeout(600);
await L.click(cat('Equipment')); await P.waitForTimeout(400);
const probes = {
  newEquipment: await h.probe(P.locator('button[aria-label="New equipment"]')),
  deleteLightArmor: await h.probe(P.locator('button[aria-label="Delete Light armor"]')),
  editLightArmor: await h.probe(P.locator('button[aria-label="Edit Light armor"]')),
};
out.panelBefore = await panelState();
await L.click(P.locator('button[aria-label="New equipment"]')); await P.waitForTimeout(900);
await openDetails(/^Slots/); await openDetails(/^Stat modifiers/); await openDetails(/^Notes/);
for (const [k, sel] of Object.entries({
  itemName: 'textarea[aria-label="Item name"]', cost: 'input[aria-label="Item point cost"]', kind: 'select[aria-label="Catalog kind"]',
  slotName: 'textarea[aria-label="Slot name"]', slotCost: 'input[aria-label="Slot cost"]', required: 'input[aria-label="Required unit tags"]',
  itemTags: 'input[aria-label="Item tags"]', health: 'input[aria-label="Health modifier"]', armor: 'input[aria-label="Armor modifier"]',
  move: 'input[aria-label="Move modifier"]', notes: 'textarea[aria-label="Equipment notes"]',
})) probes[k] = await h.probe(dlg().locator(sel));
probes.save = await h.probe(dialogButton('Save'));
probes.close = await h.probe(dialogButton('Close'));
out.kindOptions = await dlg().locator('select[aria-label="Catalog kind"] option').evaluateAll(o => o.map(x => x.value));
out.draft = await dlg().evaluate(d => ({ title: d.getAttribute('aria-label'), name: d.querySelector('textarea[aria-label="Item name"]')?.value, kind: d.querySelector('select[aria-label="Catalog kind"]')?.value }));
await close();
out.probes = probes;
out.unchanged = JSON.stringify(await lib()) === JSON.stringify(d0);
out.bad = Object.entries(probes).filter(([, v]) => v.count !== 1 || !v.visible).map(([k]) => k);
return out;
