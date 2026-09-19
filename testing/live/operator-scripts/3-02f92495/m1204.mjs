// M12-04 - Weapon configuration on a new weapon-kind item "QA Blaster" (Training rifle is left
// alone: all six test-content profiles carry it and B14-B16 battles depend on it).
// Source (EquipmentEditor.tsx WeaponEditor, content.ts parseWeapon): a band's max must exceed its
// min and bands must not overlap; a new band defaults to "Band N" 0-0, so it is edited before
// saving. The last band's remove button is disabled. Unlimited ammunition stores null.
// Non-single shapes show a size field labelled Circle diameter / Cone length / Line length; cone
// adds Cone angle and line adds Line width.
if (L.active) return { aborted: 'mission active: ' + L.active.id };
const out = {};
const NAME = 'QA Blaster', CHECK = 'Summed roll-over';
const wpn = async () => { const d = await lib(); const e = d.equipment.find(x => x.name === NAME); return e ? { kind: e.kind, weapon: e.weapon ?? null } : null; };
const wview = () => dlg().evaluate(d => {
  const sec = d.querySelector('section[aria-label="Weapon configuration"]');
  const sel = d.querySelector('select[aria-label="Saved attack check"]');
  return sec ? {
    check: sel ? sel.selectedOptions[0]?.textContent : null,
    captured: [...sec.querySelectorAll('.property-line')].map(l => (l.querySelector('span')?.textContent ?? '') + ': ' + (l.querySelector('b')?.textContent ?? '')),
    bands: [...sec.querySelectorAll('textarea')].filter(t => /^Range band \d+ name$/.test(t.getAttribute('aria-label') || '')).map((t, i) => {
      const n = i + 1, v = (k) => sec.querySelector(`input[aria-label="Range band ${n} ${k}"]`)?.value;
      return `${t.value} ${v('minimum')}-${v('maximum')} mod ${v('modifier')}`;
    }),
    removeButtons: [...sec.querySelectorAll('button')].filter(b => /^Remove range band /.test(b.getAttribute('aria-label') || '')).map(b => b.getAttribute('aria-label') + (b.disabled ? ' [disabled]' : ' [enabled]')),
    damage: sec.querySelector('input[aria-label="Damage"]')?.value, penetration: sec.querySelector('input[aria-label="Penetration"]')?.value,
    ammunition: sec.querySelector('input[aria-label="Ammunition"]')?.value, unlimited: sec.querySelector('input[aria-label="Unlimited ammunition"]')?.checked,
    shape: sec.querySelector('select[aria-label="Target shape"]')?.value,
    sizeFields: [...sec.querySelectorAll('input[type=number]')].map(i => i.getAttribute('aria-label') + '=' + i.value).filter(x => !/^Range band|^Damage|^Penetration|^Ammunition/.test(x)),
  } : { configureButton: [...d.querySelectorAll('button')].some(b => (b.textContent || '').trim() === 'Configure weapon') };
});
const after = async () => { const s = await panelState(); return { dialog: s.dialog, status: s.status, alerts: s.panelAlert }; };
const d0 = await lib();
if (d0.equipment.some(e => e.name === NAME)) return { aborted: 'QA Blaster already exists' };
await h.ensurePanel('Library panel'); await P.waitForTimeout(600);
await L.click(cat('Equipment')); await P.waitForTimeout(400);

L.startMission('M12-04');

// ---- check 1 -----------------------------------------------------------------------
let r = await L.step(`New equipment "QA Blaster": kind weapon, Configure weapon, choose the saved attack check "${CHECK}", then Save`, 'The weapon saves with a captured copy of that check', async () => {
  await L.click(P.locator('button[aria-label="New equipment"]')); await P.waitForTimeout(900);
  await setValue(dlg().locator('textarea[aria-label="Item name"]'), NAME);
  await dlg().locator('select[aria-label="Catalog kind"]').selectOption('weapon'); await P.waitForTimeout(300);
  out.unconfigured = await wview();
  await L.click(dlg().locator('button', { hasText: /^Configure weapon$/ })); await P.waitForTimeout(400);
  out.configured = await wview();
  await dlg().locator('select[aria-label="Saved attack check"]').selectOption({ label: CHECK }); await P.waitForTimeout(400);
  out.withCheck = await wview();
  await save();
});
out.s1 = { stored: await wpn(), after: await after() };
L.observe(`Before configuring, the dialog offered Configure weapon: ${out.unconfigured.configureButton}. Configure weapon produced ${JSON.stringify(out.configured)}. Choosing "${CHECK}" showed ${JSON.stringify(out.withCheck.captured)}. Stored: kind ${out.s1.stored?.kind}, check ${out.s1.stored?.weapon?.check ? JSON.stringify({ id: out.s1.stored.weapon.check.id, name: out.s1.stored.weapon.check.name }) : 'NONE'}, bands ${JSON.stringify(out.s1.stored?.weapon?.rangeBands)}; after Save ${JSON.stringify(out.s1.after)}.`);

r = await L.step('Edit QA Blaster: Add range band, rename band 1 "Close" with modifier +1, make band 2 "Long" 12-24 in with modifier -1, then Save', 'Two bands save with the edited values', async () => {
  await openEdit(NAME);
  out.reopened = await wview();
  await L.click(dlg().locator('button', { hasText: /^Add range band$/ })); await P.waitForTimeout(400);
  out.added = await wview();
  await setValue(dlg().locator('textarea[aria-label="Range band 1 name"]'), 'Close');
  await setValue(dlg().locator('input[aria-label="Range band 1 modifier"]'), 1);
  await setValue(dlg().locator('textarea[aria-label="Range band 2 name"]'), 'Long');
  await setValue(dlg().locator('input[aria-label="Range band 2 maximum"]'), 24);
  await setValue(dlg().locator('input[aria-label="Range band 2 minimum"]'), 12);
  await setValue(dlg().locator('input[aria-label="Range band 2 modifier"]'), -1);
  out.edited = await wview();
  await save();
});
out.s2 = { stored: await wpn(), after: await after() };
L.observe(`Reopened: check "${out.reopened.check}", bands ${JSON.stringify(out.reopened.bands)}. Add range band gave ${JSON.stringify(out.added.bands)} with ${JSON.stringify(out.added.removeButtons)}. After editing: ${JSON.stringify(out.edited.bands)}, ${JSON.stringify(out.edited.removeButtons)}. Stored bands ${JSON.stringify(out.s2.stored?.weapon?.rangeBands)}; after Save ${JSON.stringify(out.s2.after)}.`);

r = await L.step('Edit QA Blaster: remove the Long band, look at the last remaining band\'s remove button, then Save', 'One band remains and it cannot be removed', async () => {
  await openEdit(NAME);
  await L.click(dlg().locator('button[aria-label="Remove range band Long"]')); await P.waitForTimeout(400);
  out.removed = await wview();
  out.lastDisabled = await dlg().locator('button[aria-label="Remove range band Close"]').isDisabled();
  await save();
});
out.s3 = { stored: await wpn(), after: await after() };
L.observe(`After removing Long: ${JSON.stringify(out.removed.bands)} with ${JSON.stringify(out.removed.removeButtons)} (Close remove disabled: ${out.lastDisabled}). Stored bands ${JSON.stringify(out.s3.stored?.weapon?.rangeBands)}; after Save ${JSON.stringify(out.s3.after)}.`);

const b2 = out.s2.stored?.weapon?.rangeBands, b3 = out.s3.stored?.weapon?.rangeBands;
L.assess(1, (out.s1.stored?.weapon?.check?.name === CHECK && out.reopened.check === CHECK
  && out.added.bands.length === 2 && /^Band 2 0-0 mod 0$/.test(out.added.bands[1]) && out.added.removeButtons.every(x => x.endsWith('[enabled]'))
  && JSON.stringify(b2) === JSON.stringify([{ name: 'Close', min: 0, max: 12, modifier: 1 }, { name: 'Long', min: 12, max: 24, modifier: -1 }])
  && JSON.stringify(b3) === JSON.stringify([{ name: 'Close', min: 0, max: 12, modifier: 1 }]) && out.lastDisabled === true) ? 'PASSED' : 'FAILED',
  `The saved attack check selects: choosing "${CHECK}" showed ${JSON.stringify(out.withCheck.captured)}, the weapon stored a captured copy named "${out.s1.stored?.weapon?.check?.name}", and reopening showed it selected ("${out.reopened.check}"). Range bands add, edit and remove. Add range band appended ${JSON.stringify(out.added.bands[1])} with both remove buttons enabled (${JSON.stringify(out.added.removeButtons)}). Editing stored ${JSON.stringify(b2)}. Removing Long stored ${JSON.stringify(b3)}. The last band cannot be removed: with one band left its button read ${JSON.stringify(out.removed.removeButtons)} (isDisabled ${out.lastDisabled}), as it was on the freshly configured weapon (${JSON.stringify(out.configured.removeButtons)}).`);

// ---- check 2 -----------------------------------------------------------------------
r = await L.step('Edit QA Blaster: Damage 3, Penetration 2, Ammunition 6, then Save', 'Damage, Penetration and a finite ammunition count save', async () => {
  await openEdit(NAME);
  out.ammoBefore = await wview();
  await setValue(dlg().locator('input[aria-label="Damage"]'), 3);
  await setValue(dlg().locator('input[aria-label="Penetration"]'), 2);
  await setValue(dlg().locator('input[aria-label="Ammunition"]'), 6);
  out.ammoTyped = await wview();
  await save();
});
out.s4 = { stored: await wpn(), after: await after() };
L.observe(`Before: damage ${out.ammoBefore.damage}, penetration ${out.ammoBefore.penetration}, ammunition ${out.ammoBefore.ammunition}, unlimited ${out.ammoBefore.unlimited}. After typing: ${out.ammoTyped.damage}/${out.ammoTyped.penetration}/${out.ammoTyped.ammunition}, unlimited ${out.ammoTyped.unlimited}. Stored damage ${out.s4.stored?.weapon?.damage}, penetration ${out.s4.stored?.weapon?.penetration}, ammunition ${JSON.stringify(out.s4.stored?.weapon?.ammunition)}; after Save ${JSON.stringify(out.s4.after)}.`);

r = await L.step('Edit QA Blaster: tick Unlimited ammunition, then Save', 'Ammunition is stored as unlimited', async () => {
  await openEdit(NAME);
  out.unlBefore = await wview();
  await L.click(dlg().locator('input[aria-label="Unlimited ammunition"]')); await P.waitForTimeout(300);
  out.unlTicked = await wview();
  await save();
});
out.s5 = { stored: await wpn(), after: await after() };
L.observe(`Reopened with ammunition ${out.unlBefore.ammunition}, unlimited ${out.unlBefore.unlimited}. After ticking: ammunition field ${out.unlTicked.ammunition}, unlimited ${out.unlTicked.unlimited}. Stored ammunition ${JSON.stringify(out.s5.stored?.weapon?.ammunition)}, damage ${out.s5.stored?.weapon?.damage}, penetration ${out.s5.stored?.weapon?.penetration}; after Save ${JSON.stringify(out.s5.after)}.`);

L.assess(2, (out.s4.stored?.weapon?.damage === 3 && out.s4.stored?.weapon?.penetration === 2 && out.s4.stored?.weapon?.ammunition === 6
  && out.ammoTyped.unlimited === false && out.unlBefore.ammunition === '6' && out.unlBefore.unlimited === false
  && out.s5.stored?.weapon?.ammunition === null && out.unlTicked.unlimited === true && out.s5.stored?.weapon?.damage === 3) ? 'PASSED' : 'FAILED',
  `Damage, Penetration, Ammunition and Unlimited ammunition save. A new weapon starts with Unlimited ticked (${out.configured.unlimited}) and the field showing ${out.configured.ammunition}. Setting Damage 3, Penetration 2 and Ammunition 6 unticked Unlimited in the dialog (${out.ammoTyped.unlimited}) and stored damage ${out.s4.stored?.weapon?.damage}, penetration ${out.s4.stored?.weapon?.penetration} and ammunition ${JSON.stringify(out.s4.stored?.weapon?.ammunition)}. Reopening showed 6 with Unlimited unticked. Ticking Unlimited reset the field to ${out.unlTicked.ammunition} and stored ammunition ${JSON.stringify(out.s5.stored?.weapon?.ammunition)}, i.e. unlimited, while damage and penetration stayed ${out.s5.stored?.weapon?.damage}/${out.s5.stored?.weapon?.penetration}.`);

// ---- check 3 -----------------------------------------------------------------------
out.shapes = {};
const shapeStep = async (key, shape, label, sets) => {
  let seen = null;
  const rr = await L.step(`Edit QA Blaster: Target shape ${label}${sets.length ? ', set ' + sets.map(([f, v]) => f + ' ' + v).join(', ') : ''}, then Save`, `${label} shows ${sets.length ? 'its size fields' : 'no size field'} and saves`, async () => {
    await openEdit(NAME);
    await dlg().locator('select[aria-label="Target shape"]').selectOption(shape); await P.waitForTimeout(400);
    seen = await wview();
    for (const [f, v] of sets) await setValue(dlg().locator(`input[aria-label="${f}"]`), v);
    await save();
  });
  const st = await wpn(), af = await after();
  const w = st?.weapon;
  out.shapes[key] = { fields: seen.sizeFields, stored: w && { targetShape: w.targetShape, areaSize: w.areaSize, coneAngle: w.coneAngle, lineWidth: w.lineWidth }, after: af };
  L.observe(`${label} showed size fields ${JSON.stringify(seen.sizeFields)}. Stored ${JSON.stringify(out.shapes[key].stored)}; after Save ${JSON.stringify(af)}.`);
};
await shapeStep('single', 'single', 'Single', []);
await shapeStep('circle', 'circle', 'Circle', [['Circle diameter', 4]]);
await shapeStep('cone', 'cone', 'Cone', [['Cone length', 6], ['Cone angle', 45]]);
await shapeStep('line', 'line', 'Line', [['Line length', 8], ['Line width', 1.5]]);
await shapeStep('single2', 'single', 'Single (back)', []);
const S = out.shapes;
L.assess(3, (JSON.stringify(S.circle.fields) === '["Circle diameter=3"]' && S.circle.stored.targetShape === 'circle' && S.circle.stored.areaSize === 4
  && JSON.stringify(S.cone.fields) === '["Cone length=4","Cone angle=60"]' && S.cone.stored.targetShape === 'cone' && S.cone.stored.areaSize === 6 && S.cone.stored.coneAngle === 45
  && JSON.stringify(S.line.fields) === '["Line length=6","Line width=1"]' && S.line.stored.targetShape === 'line' && S.line.stored.areaSize === 8 && S.line.stored.lineWidth === 1.5
  && S.single.fields.length === 0 && S.single.stored.targetShape === 'single' && S.single2.fields.length === 0 && S.single2.stored.targetShape === 'single' && S.single2.stored.areaSize === 8) ? 'PASSED' : 'FAILED',
  `Each target shape shows and saves its size fields. Single showed none (${JSON.stringify(out.shapes.single.fields)}) and stored "${out.shapes.single.stored.targetShape}". Circle showed ${JSON.stringify(S.circle.fields)} and stored ${JSON.stringify(S.circle.stored)}. Cone showed ${JSON.stringify(S.cone.fields)}; the length carried over from the circle's 4, and it stored ${JSON.stringify(S.cone.stored)}. Line showed ${JSON.stringify(S.line.fields)} and stored ${JSON.stringify(S.line.stored)}. The first Single step ran while the weapon was still single, so the "no size field" evidence was repeated by switching Line back to Single: fields ${JSON.stringify(S.single2.fields)}, stored ${JSON.stringify(S.single2.stored)}, i.e. the size values are retained but hidden.`);

out.final = await wpn();
out.diagnostics = L.active.errors;
out.interactions = L.active.interactions.map(x => ({ n: x.number, error: x.error ?? null, observed: !!x.observed }));
out.assessments = Object.entries(L.active.assessments).map(([k, v]) => (Number(k) + 1) + ':' + v.status);
return out;
