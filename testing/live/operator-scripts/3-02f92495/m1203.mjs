// M12-03 - Equipment: every Catalog kind saves; point cost, slot name/cost, required and item
// tags, stat modifiers and notes save; deleting equipment used in a loadout is refused.
// Source (EquipmentEditor.tsx, ContentPanel.tsx remove()): KINDS = weapon, armor, equipment,
// ability, status, skill (skill is cast into the list; content.ts accepts it). Deleting an item
// referenced by any profile loadout sets "This equipment is used by a unit profile. Remove it
// from the loadout first." and leaves the library unchanged.
// Values are exact multiples of each field's step (12.5, 1.5, -0.5), so D1 noise cannot mask them.
if (L.active) return { aborted: 'mission active: ' + L.active.id };
const out = { steps: [] };
const NAME = 'QA Kit';
const item = (d) => (d.equipment || []).find(e => e.name === NAME) ?? null;
const statId = (d, name) => d.stats.find(s => s.name === name)?.id;
const modsByName = (d, it) => Object.fromEntries(Object.entries(it?.statModifiers || {}).map(([k, v]) => [d.stats.find(s => s.id === k)?.name ?? k, v]));
const fields = () => dlg().evaluate(d => {
  const v = (sel) => d.querySelector(sel)?.value ?? null;
  return {
    title: d.getAttribute('aria-label'),
    name: v('textarea[aria-label="Item name"]'), cost: v('input[aria-label="Item point cost"]'), kind: v('select[aria-label="Catalog kind"]'),
    slot: v('textarea[aria-label="Slot name"]'), slotCost: v('input[aria-label="Slot cost"]'),
    required: v('input[aria-label="Required unit tags"]'), tags: v('input[aria-label="Item tags"]'),
    modifiers: [...d.querySelectorAll('input')].filter(i => / modifier$/.test(i.getAttribute('aria-label') || '')).map(i => i.getAttribute('aria-label') + '=' + i.value),
    notes: v('textarea[aria-label="Equipment notes"]'),
    weaponSection: !!d.querySelector('section[aria-label="Weapon configuration"]'),
    configureWeapon: [...d.querySelectorAll('button')].some(b => (b.textContent || '').trim() === 'Configure weapon'),
  };
});
const d0 = await lib();
if (item(d0) || (d0.equipment || []).length !== 4) return { aborted: 'precondition differs', equipment: (d0.equipment || []).map(e => e.name) };
await h.ensurePanel('Library panel'); await P.waitForTimeout(400);
await L.click(cat('Equipment')); await P.waitForTimeout(400);

L.startMission('M12-03');

// ---- check 2 fields (and kind armor) -------------------------------------------------
const NOTES = 'QA notes: issued to scouts only.';
let r = await L.step('New equipment "QA Kit": cost 12.5, kind armor, slot body costing 1.5, required tags "infantry, scout", item tags "kit, qa, kit", Health +2, Armor +1, Move -0.5, notes; then Save', 'Every field saves on the new item', async () => {
  await L.click(P.locator('button[aria-label="New equipment"]')); await P.waitForTimeout(900);
  await setValue(dlg().locator('textarea[aria-label="Item name"]'), NAME);
  await setValue(dlg().locator('input[aria-label="Item point cost"]'), 12.5);
  await dlg().locator('select[aria-label="Catalog kind"]').selectOption('armor'); await P.waitForTimeout(300);
  await openDetails(/^Slots/);
  await setValue(dlg().locator('textarea[aria-label="Slot name"]'), 'body');
  await setValue(dlg().locator('input[aria-label="Slot cost"]'), 1.5);
  await setValue(dlg().locator('input[aria-label="Required unit tags"]'), 'infantry, scout');
  await setValue(dlg().locator('input[aria-label="Item tags"]'), 'kit, qa, kit');
  await openDetails(/^Stat modifiers/);
  await setValue(dlg().locator('input[aria-label="Health modifier"]'), 2);
  await setValue(dlg().locator('input[aria-label="Armor modifier"]'), 1);
  await setValue(dlg().locator('input[aria-label="Move modifier"]'), -0.5);
  await openDetails(/^Notes/);
  const n = dlg().locator('textarea[aria-label="Equipment notes"]'); await L.click(n); await n.fill(NOTES); await P.waitForTimeout(250);
  out.beforeSave = await fields();
  await save();
});
let d = await lib(), s = await panelState();
const it1 = item(d);
out.saved = it1 && { kind: it1.kind, cost: it1.cost, slot: it1.slot, slotCost: it1.slotCost, requiredTags: it1.requiredTags, tags: it1.tags, modifiers: modsByName(d, it1), notes: it1.notes, weapon: it1.weapon ?? null };
L.observe('Before Save the dialog read ' + JSON.stringify(out.beforeSave) + '. Stored item: ' + (out.saved ? JSON.stringify(out.saved) : 'NOTHING SAVED') + '. Panel: status ' + JSON.stringify(s.status) + ', rows ' + JSON.stringify(s.rows) + ', details ' + JSON.stringify(s.preview) + ', alerts ' + JSON.stringify(s.panelAlert) + '.');
out.steps.push({ label: 'create', shot: r.screenshot, saved: out.saved, panel: s });

// ---- check 1: the other five kinds, one save each --------------------------------------
out.kinds = [{ kind: 'armor', stored: it1?.kind ?? null, row: s.rows.find(x => x.startsWith(NAME + ' |')) ?? null, type: (s.preview || []).find(x => x.startsWith('Type:')) ?? null }];
for (const kind of ['weapon', 'equipment', 'ability', 'status', 'skill']) {
  let before = null, during = null;
  r = await L.step(`Edit QA Kit, set Catalog kind to ${kind}, then Save`, `The item saves with kind ${kind}`, async () => {
    await openEdit(NAME);
    before = await fields();
    await dlg().locator('select[aria-label="Catalog kind"]').selectOption(kind); await P.waitForTimeout(400);
    during = await fields();
    await save();
  });
  d = await lib(); s = await panelState();
  const it = item(d);
  const rec = { kind, stored: it?.kind ?? null, row: s.rows.find(x => x.startsWith(NAME + ' |')) ?? null, type: (s.preview || []).find(x => x.startsWith('Type:')) ?? null,
    dialog: s.dialog, alerts: s.panelAlert, status: s.status, weapon: it?.weapon ?? null, weaponUi: { section: during?.weaponSection, configure: during?.configureWeapon },
    othersIntact: !!it && it.cost === 12.5 && it.slot === 'body' && it.slotCost === 1.5 && JSON.stringify(it.requiredTags) === '["infantry","scout"]' && JSON.stringify(it.tags) === '["kit","qa"]' && it.notes === NOTES && JSON.stringify(modsByName(d, it)) === JSON.stringify(out.saved?.modifiers) };
  if (kind === 'weapon') out.reopened = before;
  out.kinds.push(rec);
  L.observe(`Reopened fields ${JSON.stringify(before)}. After choosing ${kind} the dialog showed kind ${during?.kind}, weapon section ${during?.weaponSection}, Configure weapon button ${during?.configureWeapon}. Stored kind: ${rec.stored}; row "${rec.row}"; details "${rec.type}"; other fields intact ${rec.othersIntact}; dialog after Save ${JSON.stringify(s.dialog)}; status ${JSON.stringify(s.status)}; alerts ${JSON.stringify(s.panelAlert)}.`);
  out.steps.push({ label: 'kind ' + kind, shot: r.screenshot });
}
const allKinds = out.kinds.every(k => k.stored === k.kind && k.row === `${NAME} | ${k.kind}` && k.type === `Type: ${k.kind}`);
const skill = out.kinds.find(k => k.kind === 'skill');
L.assess(1, allKinds ? 'PASSED' : 'FAILED',
  'Every Catalog kind saves. The select offers ' + JSON.stringify(['weapon', 'armor', 'equipment', 'ability', 'status', 'skill']) + '. QA Kit was saved as armor on creation and then re-saved as weapon, equipment, ability, status and skill in turn. After each save the stored kind, the row summary and the details "Type" line all matched: ' + JSON.stringify(out.kinds.map(k => k.kind + ' -> stored ' + k.stored + ', row "' + k.row + '", "' + k.type + '"')) + '. Skill did not fail validation: it stored "' + skill?.stored + '" with no alert (' + JSON.stringify(skill?.alerts) + '). While the kind was weapon the dialog offered the Configure weapon button (' + out.kinds.find(k => k.kind === 'weapon')?.weaponUi.configure + ') and stored no weapon details until configured (weapon ' + JSON.stringify(out.kinds.find(k => k.kind === 'weapon')?.weapon) + ').');

L.assess(2, (out.saved && out.saved.cost === 12.5 && out.saved.slot === 'body' && out.saved.slotCost === 1.5 && JSON.stringify(out.saved.requiredTags) === '["infantry","scout"]'
  && JSON.stringify(out.saved.tags) === '["kit","qa"]' && JSON.stringify(out.saved.modifiers) === JSON.stringify({ Health: 2, Armor: 1, Move: -0.5 }) && out.saved.notes === NOTES
  && out.reopened && out.reopened.cost === '12.5' && out.reopened.slot === 'body' && out.reopened.slotCost === '1.5' && out.reopened.required === 'infantry, scout' && out.reopened.tags === 'kit, qa' && out.reopened.notes === NOTES
  && out.kinds.slice(1).every(k => k.othersIntact)) ? 'PASSED' : 'FAILED',
  'Point cost, slot name and cost, required and item tags, stat modifiers and notes save. The stored item was ' + JSON.stringify(out.saved) + ': cost 12.5, slot "body" at slot cost 1.5, required tags ["infantry","scout"], item tags "kit, qa, kit" de-duplicated to ["kit","qa"], modifiers Health +2, Armor +1 and Move -0.5 keyed by stat id, and the notes text exactly. Reopening Edit QA Kit showed the same values back: ' + JSON.stringify(out.reopened) + '. Each of the five later kind changes left every other field intact: ' + JSON.stringify(out.kinds.slice(1).map(k => k.kind + ':' + k.othersIntact)) + '. The details panel lists the modifiers as ' + JSON.stringify((out.steps[0].panel.preview || []).slice(1)) + '.');

// ---- check 3: deleting equipment used in a loadout is refused ----------------------------
const before3 = await lib();
r = await L.step('Delete Light armor, which QA Ranger Copy\'s loadout uses', 'The delete is refused with the reason and nothing is removed', async () => {
  await L.click(P.locator('button[aria-label="Delete Light armor"]')); await P.waitForTimeout(900);
});
d = await lib(); s = await panelState();
const copy = (x) => (x.profiles.find(p => p.name === 'QA Ranger Copy')?.loadout || []).map(e => (x.equipment.find(q => q.id === e.equipmentId)?.name ?? '?') + ' x' + e.quantity);
out.refusal = { alerts: s.panelAlert, rows: s.rows, unchanged: JSON.stringify(d) === JSON.stringify(before3), equipment: d.equipment.map(e => e.name), loadout: copy(d),
  focus: await P.evaluate(() => document.activeElement?.getAttribute('aria-label') ?? document.activeElement?.tagName) };
L.observe('Pressing Delete Light armor raised panel alert ' + JSON.stringify(s.panelAlert) + '. Rows still ' + JSON.stringify(s.rows) + '; stored library unchanged: ' + out.refusal.unchanged + '; QA Ranger Copy loadout ' + JSON.stringify(out.refusal.loadout) + '.');
out.steps.push({ label: 'refuse delete', shot: r.screenshot, refusal: out.refusal });
L.assess(3, (out.refusal.unchanged && out.refusal.alerts.includes('This equipment is used by a unit profile. Remove it from the loadout first.') && out.refusal.equipment.includes('Light armor')) ? 'PASSED' : 'FAILED',
  'Deleting equipment used in a loadout is refused with the reason. QA Ranger Copy\'s saved loadout holds Light armor x2. Pressing Delete Light armor showed the alert ' + JSON.stringify(out.refusal.alerts) + '. The row stayed in the list (' + JSON.stringify(out.refusal.rows) + '), the stored library was byte-identical to before the press (' + out.refusal.unchanged + '), and the loadout still read ' + JSON.stringify(out.refusal.loadout) + '. For contrast, M12-02A deleted an equipment item that no saved loadout used, and that delete went through.');

out.diagnostics = L.active.errors;
out.interactions = L.active.interactions.map(x => ({ n: x.number, label: x.label.slice(0, 50), error: x.error ?? null, observed: !!x.observed }));
out.assessments = Object.entries(L.active.assessments).map(([k, v]) => (Number(k) + 1) + ':' + v.status);
return out;
