// M19-06 - Creating a controlled experiment. Source: ExperimentPanel.tsx ("Controlled experiments" > "Create an experiment":
// Experiment name / seeds / change (Battle rule | Unit profile stat | Weapon); rule -> Field (damage, penetration, actionsPerUnit,
// moveAllowance, rangedRange); unit -> Experiment profile + Experiment stat; weapon -> Field (damage, penetration) + Experiment weapon;
// Variant value; "Save controlled experiment" -> "Both frozen versions saved. Run each version, then compare.").
// runExperiments.createExperiment refusals: "Use an experiment name and a finite variation value." / "Choose a deployed profile and a
// value within the stat limits." / "Choose an existing weapon and supported field." / "The variant must change the selected value.".
// Reference battles have no weapons, so the weapon save uses the M17-01B portable battle (QA Blaster, damage 3) with both teams automated.
// M19-06B: second re-run of M19-06 (M19-06 BLOCKED: assumed stat id; M19-06A BLOCKED: an escaped pattern lost its backslash). Every option is resolved by its visible label from the
// rendered select before it is chosen (pickLabel); a missing option returns 'no option' instead of calling selectOption.
if (L.active) return { aborted: 'mission active: ' + L.active.id };
if (!L.data.batches.flatMap(b => b.missions).some(m => m.id === 'M19-06B')) return { aborted: 'M19-06B not registered' };
const out = {};
const EP = () => P.locator('details.simulation-runs').filter({ has: P.locator('summary', { hasText: /^Controlled experiments$/ }) });
const F = (l) => EP().locator(`[aria-label="${l}"]`);
const fillIn = async (l, v) => { const f = F(l); if ((await f.count()) !== 1 || !(await f.isVisible()) || !(await f.isEnabled())) return 'unavailable'; await f.fill(String(v)); await P.keyboard.press('Tab'); await P.waitForTimeout(200); return 'set'; };
const pick = async (l, opt) => { const s = F(l); if ((await s.count()) !== 1 || !(await s.isVisible()) || !(await s.isEnabled())) return 'unavailable'; await s.selectOption(opt); await P.waitForTimeout(300); return 'chosen ' + JSON.stringify(opt); };
const pickLabel = async (l, re) => { const v = await P.evaluate(([lab, src]) => { const d = [...document.querySelectorAll('details.simulation-runs')].find(x => x.querySelector('summary')?.textContent === 'Controlled experiments'); const o = [...(d?.querySelector(`select[aria-label="${lab}"]`)?.options ?? [])].find(x => new RegExp(src).test(x.textContent)); return o ? o.value : null; }, [l, re]); return v === null ? 'no option ' + re : pick(l, v); };
const saveExp = async () => { const r = await press(EP().locator('button', { hasText: /^Save controlled experiment$/ })); await P.waitForTimeout(900); return r; };
const form = () => P.evaluate(() => {
  const d = [...document.querySelectorAll('details.simulation-runs')].find(x => x.querySelector('summary')?.textContent === 'Controlled experiments'); if (!d) return null;
  const q = l => { const e = d.querySelector(`[aria-label="${l}"]`); if (!e) return null; return e.tagName === 'SELECT' ? { value: e.value, label: e.selectedOptions[0]?.textContent, options: [...e.options].map(o => o.textContent + (o.value !== o.textContent ? '=' + o.value : '')) } : e.value; };
  return { name: q('Experiment name'), seeds: q('Experiment seeds'), change: q('Experiment change'), field: q('Experiment field'), profile: q('Experiment profile'), stat: q('Experiment stat'), weapon: q('Experiment weapon'), value: q('Variant value'), saved: q('Saved experiment'), summary: [...d.querySelectorAll('section.milestone-play > p')].map(p => p.textContent).find(t => / change: /.test(t)) ?? null, status: d.querySelector('section.milestone-play > p[role="status"]')?.textContent?.trim() ?? null };
});
const store = () => P.evaluate(() => new Promise((resolve) => { const req = indexedDB.open('nexus.simulation-runs.v1'); req.onsuccess = () => { const db = req.result; const tx = db.transaction(['experiments', 'batches', 'runs'], 'readonly'); const e = tx.objectStore('experiments').getAll(); const b = tx.objectStore('batches').getAll(); const r = tx.objectStore('runs').getAll(); tx.oncomplete = () => { const batches = b.result.map(x => x.value), runs = r.result.map(x => x.value); resolve({ batches: batches.length, runs: runs.length, experiments: e.result.map(x => x.value).map(ex => { const v = ex.variation; const val = (rt) => v.kind === 'rule' ? rt.rules[v.field] : v.kind === 'unit' ? 'units ' + rt.setup.units.filter(u => u.profileId === v.profileId).map(u => u.stats[v.statId] + '/' + u.profileSnapshot?.stats?.[v.statId]).join(',') + ' profile ' + rt.setup.content.profiles.find(p => p.id === v.profileId)?.stats?.[v.statId] : rt.setup.content.equipment?.find(q => q.id === v.equipmentId)?.weapon?.[v.field]; const side = id => { const bt = batches.find(q => q.id === id); const rs = runs.filter(q => q.batchId === id).sort((a, c) => a.index - c.index); return { name: bt?.name, seeds: bt?.seeds, statuses: rs.map(q => q.status), values: rs.map(q => val(q.initial)), seedsRun: rs.map(q => q.initial.seed), automated: rs.every(q => Object.values(q.initial.automation?.teams ?? {}).length > 0 && Object.values(q.initial.automation.teams).every(Boolean)) }; }; return { name: ex.name, variation: v, before: ex.before, seeds: ex.seeds, baseline: side(ex.baseline), variant: side(ex.variant) }; }) }); db.close(); }; }; req.onerror = () => resolve({ error: String(req.error) }); }));
const pre = await P.evaluate(() => document.querySelector('header small')?.textContent);
if (!['LIVE BATTLE', 'BOARD EDITOR'].includes(pre)) return { aborted: 'precondition', pre };

L.startMission('M19-06B');

const c1 = {};
let r = await L.step('Recorded setup: load the Summed roll-over reference battle with "Configure both teams for automation" ticked; Battle panel > Controlled experiments > Create an experiment: read the defaults; name "QA Exp damage B", seeds "1, 2, 3", change Battle rule, field damage, variant value 2; Save controlled experiment; read the message, saved experiment and summary, and the stored experiment and batches', '"Save controlled experiment" saves a Battle rule change (damage 1 -> 2) with matched seeds', async () => {
  await h.ensurePanel('Battle panel'); await P.waitForTimeout(500);
  await openRefs();
  const box = bp().locator('label', { hasText: /^Configure both teams for automation$/ }).locator('input[type="checkbox"]');
  if ((await box.count()) === 1 && await box.isVisible() && !(await box.isChecked())) { await L.click(box); await P.waitForTimeout(200); }
  c1.load = await press(bp().locator('button', { hasText: /^Load Summed roll-over$/ })); await P.waitForTimeout(1500);
  c1.battle = await P.evaluate(() => ({ brand: document.querySelector('header small')?.textContent, sector: document.querySelector('header')?.textContent?.match(/SECTOR (.*?)Select/)?.[1] ?? null }));
  await openSummaryIn(bp(), 'Controlled experiments'); await openSummaryIn(EP(), 'Create an experiment');
  c1.defaults = await form(); c1.storeBefore = await store();
  c1.name = await fillIn('Experiment name', 'QA Exp damage B'); c1.seeds = await fillIn('Experiment seeds', '1, 2, 3');
  c1.change = await pickLabel('Experiment change', '^Battle rule$'); c1.field = await pickLabel('Experiment field', '^damage$'); c1.value = await fillIn('Variant value', 2);
  c1.save = await saveExp(); c1.after = await form(); c1.store = await store();
});
L.observe(`Load ${c1.load}: ${JSON.stringify(c1.battle)}. Defaults ${JSON.stringify(c1.defaults)}. Store before: ${c1.storeBefore?.experiments?.length} experiments, ${c1.storeBefore?.batches} batches. Inputs: ${c1.name}/${c1.seeds}/${c1.change}/${c1.field}/${c1.value}. Save ${c1.save}: ${JSON.stringify(c1.after)}. Stored: ${JSON.stringify(c1.store)}.`);

const c2 = {};
r = await L.step('Change "Unit profile stat": read the selects; choose the first Scout profile (relay-scout), stat Move, value 8, name "QA Exp unit move B"; Save. Change "Weapon": read the selects. Then Battle files and examples > Portable saves and recovery > Load portable battle (QA Blaster, damage 3); set both teams Automated with morale and rally checks bound; Controlled experiments: Weapon, QA Blaster, field damage, value 4, name "QA Exp weapon B"; Save', 'Unit profile stat and Weapon changes show their field selects and save valid values', async () => {
  c2.unitKind = await pickLabel('Experiment change', '^Unit profile stat$'); c2.unitForm = await form();
  c2.unitInputs = [await fillIn('Experiment name', 'QA Exp unit move B'), await pickLabel('Experiment profile', '^Scout$'), await pickLabel('Experiment stat', '^Move '), await fillIn('Variant value', 8)];
  c2.unitSave = await saveExp(); c2.unitAfter = await form();
  c2.weaponKind = await pickLabel('Experiment change', '^Weapon$'); c2.weaponFormRef = await form();
  await openSummaryIn(bp(), 'Battle files and examples'); await openSummaryIn(bp(), 'Portable saves and recovery');
  c2.portable = await press(bp().locator('button', { hasText: /^Load portable battle$/ })); await P.waitForTimeout(2000);
  c2.battle = await P.evaluate(() => ({ brand: document.querySelector('header small')?.textContent, sector: document.querySelector('header')?.textContent?.match(/SECTOR (.*?)Select/)?.[1] ?? null, msgs: [...document.querySelectorAll('section[aria-label="Combat controls"] > p[role="status"], section[aria-label="Combat controls"] > p[role="alert"]')].map(p => p.textContent.trim()) }));
  await openSummaryIn(bp(), 'Automated players');
  const AP = P.locator('section[aria-label="Automated players"]');
  const ids = await P.evaluate(() => [...document.querySelectorAll('section[aria-label="Automated players"] select[aria-label$=" control"]')].map(s => s.getAttribute('aria-label').replace(/ control$/, '')));
  c2.teams = [];
  for (const id of ids) {
    const t = { id };
    const ctl = AP.locator(`select[aria-label="${id} control"]`);
    if ((await ctl.count()) === 1 && await ctl.isVisible() && await ctl.isEnabled() && (await ctl.inputValue()) !== 'automated') { await ctl.selectOption('automated'); await P.waitForTimeout(300); }
    t.control = await P.evaluate((l) => document.querySelector(`section[aria-label="Automated players"] select[aria-label="${l}"]`)?.value ?? null, id + ' control');
    const fs = AP.locator('fieldset.automation-team').filter({ has: P.locator(`select[aria-label="${id} control"]`) });
    await openSummaryIn(fs, 'Behaviour settings');
    for (const kind of ['morale', 'rally']) {
      const s = AP.locator(`select[aria-label="${id} ${kind} check"]`);
      if ((await s.count()) === 1 && await s.isVisible() && await s.isEnabled()) { const v = await s.evaluate(e => [...e.options].find(o => o.value)?.value ?? null); if (v && (await s.inputValue()) !== v) { await s.selectOption(v); await P.waitForTimeout(250); } t[kind] = await s.evaluate(e => e.selectedOptions[0]?.textContent); } else t[kind] = 'absent';
    }
    const rd = AP.locator(`input[aria-label="${id} retreat distance"]`);
    if ((await rd.count()) === 1 && await rd.isVisible() && await rd.isEnabled()) { if (!Number(await rd.inputValue())) { await rd.fill('2'); await P.keyboard.press('Tab'); await P.waitForTimeout(250); } t.retreat = await rd.inputValue(); }
    c2.teams.push(t);
  }
  c2.apStatus = await P.evaluate(() => [...document.querySelectorAll('section[aria-label="Automated players"] [role="status"], section[aria-label="Automated players"] [role="alert"]')].map(p => p.textContent.trim()));
  await openSummaryIn(bp(), 'Controlled experiments'); await openSummaryIn(EP(), 'Create an experiment');
  c2.weaponForm = await form();
  const blaster = await P.evaluate(() => { const d = [...document.querySelectorAll('details.simulation-runs')].find(x => x.querySelector('summary')?.textContent === 'Controlled experiments'); return [...(d?.querySelector('select[aria-label="Experiment weapon"]')?.options ?? [])].find(o => o.textContent === 'QA Blaster')?.value ?? null; });
  c2.weaponInputs = [await fillIn('Experiment name', 'QA Exp weapon B'), await pickLabel('Experiment change', '^Weapon$'), await pickLabel('Experiment field', '^damage$'), await pickLabel('Experiment weapon', '^QA Blaster$'), await fillIn('Variant value', 4)];
  c2.weaponSave = await saveExp(); c2.weaponAfter = await form(); c2.store = await store();
});
L.observe(`Unit profile stat: ${c2.unitKind}; form ${JSON.stringify(c2.unitForm)}; inputs ${JSON.stringify(c2.unitInputs)}; save ${c2.unitSave}: ${JSON.stringify(c2.unitAfter)}. Weapon on the reference battle: ${c2.weaponKind}; form ${JSON.stringify(c2.weaponFormRef)}. Load portable battle ${c2.portable}: ${JSON.stringify(c2.battle)}. Automated players: ${JSON.stringify(c2.teams)}; status ${JSON.stringify(c2.apStatus)}. Weapon form ${JSON.stringify(c2.weaponForm)}; inputs ${JSON.stringify(c2.weaponInputs)}; save ${c2.weaponSave}: ${JSON.stringify(c2.weaponAfter)}. Stored: ${JSON.stringify(c2.store)}.`);

const c3 = { tries: [] };
r = await L.step('On the portable battle, try to save: (a) Weapon QA Blaster damage 3 (no change); (b) Battle rule damage with "1e999" typed into Variant value (non-finite); (c) Unit profile stat with profile "Choose profile", stat Move, value 2 (missing profile); (d) Weapon with "Choose weapon" (missing weapon); read each message and the stored experiment count', 'No change, a non-finite value, or a missing profile or weapon is refused with its message', async () => {
  const count = async () => (await store()).experiments?.length;
  const before = await count();
  const attempt = async (label, setup) => { const n0 = await count(); const s = await setup(); const save = await saveExp(); const f = await form(); c3.tries.push({ label, setup: s, save, status: f?.status, saved: f?.saved?.label, summary: f?.summary, value: f?.value, stored: (await count()) - n0 }); };
  const blaster = await P.evaluate(() => { const d = [...document.querySelectorAll('details.simulation-runs')].find(x => x.querySelector('summary')?.textContent === 'Controlled experiments'); return [...(d?.querySelector('select[aria-label="Experiment weapon"]')?.options ?? [])].find(o => o.textContent === 'QA Blaster')?.value ?? null; });
  await attempt('no change: Weapon QA Blaster damage 3', async () => [await fillIn('Experiment name', 'QA Exp no change B'), await pickLabel('Experiment change', '^Weapon$'), await pickLabel('Experiment field', '^damage$'), await pickLabel('Experiment weapon', '^QA Blaster$'), await fillIn('Variant value', 3)]);
  await attempt('non-finite: Battle rule damage "1e999"', async () => {
    const steps = [await fillIn('Experiment name', 'QA Exp non-finite B'), await pickLabel('Experiment change', '^Battle rule$'), await pickLabel('Experiment field', '^damage$')];
    const v = F('Variant value');
    if ((await v.count()) === 1 && await v.isVisible() && await v.isEnabled()) { await L.click(v); await P.keyboard.press('Control+A'); const seq = []; for (const ch of '1e999') { await P.keyboard.type(ch); await P.waitForTimeout(150); seq.push(ch + '→' + JSON.stringify(await v.evaluate(e => e.value))); } await P.waitForTimeout(300); steps.push('typed 1e999 one key at a time: ' + seq.join(' ')); steps.push(await v.evaluate(e => ({ value: e.value, badInput: e.validity.badInput, valid: e.validity.valid }))); }
    return steps;
  });
  await attempt('missing profile: Unit profile stat, "Choose profile", Move, 2', async () => [await fillIn('Experiment name', 'QA Exp missing profile B'), await pickLabel('Experiment change', '^Unit profile stat$'), await pickLabel('Experiment profile', '^Choose profile$'), await pickLabel('Experiment stat', '^Move '), await fillIn('Variant value', 2)]);
  await attempt('missing weapon: Weapon, "Choose weapon", damage 5', async () => [await fillIn('Experiment name', 'QA Exp missing weapon B'), await pickLabel('Experiment change', '^Weapon$'), await pickLabel('Experiment field', '^damage$'), await pickLabel('Experiment weapon', '^Choose weapon$'), await fillIn('Variant value', 5)]);
  c3.before = before; c3.after = await count(); c3.store = await store();
});
L.observe(`Attempts: ${JSON.stringify(c3.tries)}. Stored experiments ${c3.before} -> ${c3.after}. Names ${JSON.stringify(c3.store?.experiments?.map(e => e.name + ' ' + JSON.stringify(e.variation) + ' before ' + e.before))}.`);

out.c1 = c1; out.c2 = c2; out.c3 = c3;
out.diagnostics = L.active.errors;
out.interactions = L.active.interactions.map(x => ({ n: x.number, error: x.error ?? null }));
return out;
