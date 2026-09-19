// M16-07A - re-run of M16-07 (BLOCKED: Package name is a textarea, my locator used input).
// M16-07 - Game system package authoring ("Game system and advanced rules", MilestoneAuthoring). Tabs: system,
// actions, statuses, sequences, resources (Pools/Recovery), equipment, interrupts, areas, movement (Movement/Forced
// movement), scenario / terrain. JsonField: "Invalid JSON. Last valid value is retained.". Save system -> validate,
// revision+1, localStorage nexus.manual-mechanics.v1 (CombatPanel reloads it on mount). Duplicate package ("Independent
// package copy created.", name + " copy", revision 1), Export (<slug>.json), Import ("Package imported and validated."
// or the parse error), "Disable linked Phase 2 package" (draft.phase2 = undefined). Check 3 edits are cancelled.
if (L.active) return { aborted: 'mission active: ' + L.active.id };
const fs = await import('node:fs'); const path = await import('node:path');
const SP = 'C:/Users/Admin/AppData/Local/Temp/claude/D--AI-Workstation-Battleground-builder/02f92495-899e-49be-a155-e4fc77b77c8d/scratchpad';
const out = {};
const D = () => P.locator('dialog.authoring-dialog[open]');
const downloads = () => fs.readdirSync(L.directory).filter(f => /\.json$/.test(f) && !/report\.json$/.test(f));
const toRules = async () => {
  const back = P.locator('button', { hasText: /^Back to board editor$/ });
  for (let i = 0; i < await back.count(); i++) if (await back.nth(i).isVisible()) { await L.click(back.nth(i)); await P.waitForTimeout(900); break; }
  await h.ensurePanel('Battle panel'); await P.waitForTimeout(800);
  let how = 'existing';
  if (!(await bp().locator('nav[aria-label="Battle setup views"]').count())) {
    const resume = bp().locator('button', { hasText: /^Resume current setup$/ });
    if ((await resume.count()) === 1 && await resume.isVisible()) { await L.click(resume); await P.waitForTimeout(1200); how = 'resumed'; }
    else { const b = bp().locator('button', { hasText: /^Begin setup$/ }); if ((await b.count()) === 1 && await b.isVisible() && await b.isEnabled()) { await L.click(b); await P.waitForTimeout(1200); how = 'begun'; } else how = 'none'; }
  }
  const rp = bp().locator('nav[aria-label="Battle setup views"] button', { hasText: /Rules & play/ });
  if ((await rp.count()) === 1) { await L.click(rp); await P.waitForTimeout(500); }
  return how;
};
const openDialog = async () => { const b = cs().locator('button', { hasText: /^Author actions, effects and advanced rules$/ }); const st = await press(b); await P.waitForTimeout(500); return st; };
const tab = async (name) => { const t = D().locator('.milestone-tabs button', { hasText: new RegExp('^' + name + '$') }); if ((await t.count()) === 1) { await L.click(t); await P.waitForTimeout(350); return true; } return false; };
const inventory = () => D().evaluate(d => { const body = d; const labels = [...body.querySelectorAll('input, select, textarea')].filter(e => e.offsetParent !== null || e.closest('details')).map(e => (e.getAttribute('aria-label') || e.closest('label')?.querySelector('span')?.textContent || e.type || e.tagName).trim()); return { sections: [...body.querySelectorAll('.section-label')].map(s => s.textContent), fields: [...new Set(labels)], buttons: [...new Set([...body.querySelectorAll('button')].filter(b => !b.closest('.milestone-tabs')).map(b => (b.textContent.trim() || b.getAttribute('aria-label') || '').replace(/\s+/g, ' ')))], definitions: d.querySelector('select[aria-label="Definition"]') ? d.querySelector('select[aria-label="Definition"]').options.length : null, expert: [...body.querySelectorAll('summary')].map(s => s.textContent).filter(t => /Expert JSON/.test(t)).length }; });
const sysState = () => D().evaluate(d => ({ name: d.querySelector('textarea[aria-label="Package name"]')?.value ?? null, description: d.querySelector('input[aria-label="Description"]')?.value ?? null, lines: [...d.querySelectorAll('.property-line')].map(p => p.textContent).slice(0, 6), status: d.querySelector('p[role="status"]')?.textContent ?? null }));
const stored = () => P.evaluate(() => { const r = localStorage.getItem('nexus.manual-mechanics.v1'); if (!r) return null; const v = JSON.parse(r); return { name: v.name, revision: v.revision, description: v.system?.description, phase2: !!v.phase2 }; });
const pre = await bstate();
if (!['LIVE BATTLE', 'BATTLE SETUP', 'BOARD EDITOR'].includes(pre.brand)) return { aborted: 'precondition', pre: pre.brand };

L.startMission('M16-07A');

const c1 = {};
let r = await L.step('Recorded setup: press Cancel on the dialog left open by M16-07 (discarding its duplicated draft); Back to board editor; open a battle setup in the Battle panel and go to Rules & play; press "Author actions, effects and advanced rules". Then visit every tab (system through scenario / terrain, including the Pools / Recovery and Movement / Forced movement views) and record its controls', 'Every tab opens and its control inventory is recorded', async () => {
  c1.leftover = (await D().count()) ? await press(D().locator('button', { hasText: /^Cancel$/ })) : 'none'; await P.waitForTimeout(400);
  c1.how = await toRules(); c1.system = await cs().evaluate(s => [...s.querySelectorAll('.property-line')].map(p => p.textContent).filter(t => /^System|^Definitions/.test(t)));
  c1.open = await openDialog(); c1.title = await D().evaluate(d => d.querySelector('h2, h3, .dialog-title, header')?.textContent?.trim() ?? null).catch(() => null);
  c1.storedBefore = await stored();
  c1.tabs = {};
  for (const t of ['system', 'actions', 'statuses', 'sequences', 'resources', 'equipment', 'interrupts', 'areas', 'movement', 'scenario / terrain']) {
    if (!(await tab(t))) { c1.tabs[t] = 'tab missing'; continue; }
    c1.tabs[t] = await inventory();
    if (t === 'resources') { await L.click(D().locator('nav[aria-label="Resource views"] button', { hasText: /^Recovery$/ })); await P.waitForTimeout(300); c1.tabs['resources / Recovery'] = await inventory(); }
    if (t === 'movement') { await L.click(D().locator('nav[aria-label="Movement views"] button', { hasText: /^Forced movement$/ })); await P.waitForTimeout(300); c1.tabs['movement / Forced movement'] = await inventory(); }
  }
});
L.observe(`Leftover dialog ${c1.leftover}. Setup ${c1.how}; ${JSON.stringify(c1.system)}. Dialog ${c1.open} "${c1.title}". Stored system before: ${JSON.stringify(c1.storedBefore)}. Inventory: ${JSON.stringify(c1.tabs)}.`);

const c2 = {};
r = await L.step('On the actions tab open "Assignments (structured JSON) · Expert JSON", type invalid JSON, then restore the original text; on the system tab change Description to "QA M16-07A description" and press Save system; reload the page, reopen the setup\'s Rules & play and the dialog, and read the system tab', 'Invalid JSON shows the retained-value message; a valid saved change persists after a reload', async () => {
  await tab('actions');
  const sum = D().locator('summary', { hasText: /^Assignments \(structured JSON\) · Expert JSON$/ });
  if ((await sum.count()) === 1 && !(await sum.evaluate(e => e.parentElement.open))) { await L.click(sum); await P.waitForTimeout(250); }
  const ta = D().locator('textarea[aria-label="Assignments (structured JSON)"]');
  c2.original = (await ta.inputValue()).slice(0, 120);
  const orig = await ta.inputValue();
  await L.click(ta); await ta.fill('{ "broken": '); await P.waitForTimeout(300);
  c2.invalid = await D().evaluate(d => ({ alert: [...d.querySelectorAll('[role="alert"]')].map(a => a.textContent), invalid: d.querySelector('textarea[aria-label="Assignments (structured JSON)"]')?.getAttribute('aria-invalid') }));
  await ta.fill(orig); await P.waitForTimeout(300);
  c2.restored = await D().evaluate(d => ({ alert: [...d.querySelectorAll('[role="alert"]')].map(a => a.textContent), invalid: d.querySelector('textarea[aria-label="Assignments (structured JSON)"]')?.getAttribute('aria-invalid') }));
  await tab('system');
  const desc = D().locator('input[aria-label="Description"]');
  await setValue(desc, 'QA M16-07A description');
  c2.draft = await sysState();
  c2.save = await press(D().locator('button', { hasText: /^Save system$/ })); await P.waitForTimeout(500);
  c2.dialogOpen = (await D().count()) > 0; c2.storedAfterSave = await stored();
  c2.systemLine = await cs().evaluate(s => [...s.querySelectorAll('.property-line')].map(p => p.textContent).filter(t => /^System|^Definitions/.test(t)));
  await P.reload({ waitUntil: 'load' }); await P.waitForTimeout(2500);
  c2.how = await toRules(); c2.reopen = await openDialog(); await tab('system');
  c2.afterReload = await sysState(); c2.storedAfterReload = await stored();
});
L.observe(`Expert JSON original ${JSON.stringify(c2.original)}; invalid ${JSON.stringify(c2.invalid)}; restored ${JSON.stringify(c2.restored)}. Draft ${JSON.stringify(c2.draft)}. Save ${c2.save}; dialog open after save ${c2.dialogOpen}; stored ${JSON.stringify(c2.storedAfterSave)}; setup lines ${JSON.stringify(c2.systemLine)}. After reload (${c2.how}, dialog ${c2.reopen}): ${JSON.stringify(c2.afterReload)}; stored ${JSON.stringify(c2.storedAfterReload)}.`);

const c3 = {};
const bad = SP + '/m1607-malformed.json'; fs.writeFileSync(bad, '{ "schema": "nexus.milestone", "system": ');
const before = new Set(downloads());
r = await L.step('System tab: press "Duplicate package", then "Export"; press "Import" and choose the exported file, then "Import" with a malformed file; on scenario / terrain press "Disable linked Phase 2 package"; then Cancel and confirm the saved system is unchanged', 'Each control behaves as labelled, and Cancel discards the draft', async () => {
  c3.start = await sysState();
  c3.dup = await press(D().locator('button', { hasText: /^Duplicate package$/ })); c3.afterDup = await sysState();
  c3.export = await press(D().locator('button', { hasText: /^Export$/ })); await P.waitForTimeout(2000);
  c3.files = downloads().filter(f => !before.has(f));
  const exported = c3.files.find(f => /copy\.json$/.test(f)) ?? c3.files[0];
  c3.exportedSummary = exported ? (() => { const v = JSON.parse(fs.readFileSync(path.join(L.directory, exported), 'utf8')); return { file: exported, name: v.name, revision: v.revision, idChanged: v.id !== c1.storedBefore?.id, phase2: !!v.phase2 }; })() : null;
  await setValue(D().locator('textarea[aria-label="Package name"]'), 'QA temporary rename');
  c3.renamed = await sysState();
  if (exported) { const [fc] = await Promise.all([P.waitForEvent('filechooser', { timeout: 8000 }), L.click(D().locator('button', { hasText: /^Import$/ }))]); await fc.setFiles(path.join(L.directory, exported)); await P.waitForTimeout(800); }
  c3.imported = await sysState();
  { const [fc] = await Promise.all([P.waitForEvent('filechooser', { timeout: 8000 }), L.click(D().locator('button', { hasText: /^Import$/ }))]); await fc.setFiles(bad); await P.waitForTimeout(800); }
  c3.malformed = await sysState();
  await tab('scenario / terrain');
  c3.p2before = await D().evaluate(d => (d.querySelector('textarea[aria-label="Phase 2 package (structured JSON)"]')?.value ?? '').slice(0, 80));
  c3.disable = await press(D().locator('button', { hasText: /^Disable linked Phase 2 package$/ }));
  c3.p2after = await D().evaluate(d => ({ value: (d.querySelector('textarea[aria-label="Phase 2 package (structured JSON)"]')?.value ?? '').slice(0, 80), sections: [...d.querySelectorAll('.section-label')].map(s => s.textContent) }));
  c3.cancel = await press(D().locator('button', { hasText: /^Cancel$/ })); await P.waitForTimeout(400);
  c3.closed = (await D().count()) === 0; c3.stored = await stored();
  c3.systemLine = await cs().evaluate(s => [...s.querySelectorAll('.property-line')].map(p => p.textContent).filter(t => /^System|^Definitions/.test(t)));
});
L.observe(`Start ${JSON.stringify(c3.start)}. Duplicate ${c3.dup}: ${JSON.stringify(c3.afterDup)}. Export ${c3.export}: ${JSON.stringify(c3.files)} ${JSON.stringify(c3.exportedSummary)}. Renamed ${JSON.stringify(c3.renamed?.name)}; import of the export: ${JSON.stringify(c3.imported)}; malformed import: ${JSON.stringify(c3.malformed)}. Phase 2 JSON before ${JSON.stringify(c3.p2before)}; Disable ${c3.disable}: ${JSON.stringify(c3.p2after)}. Cancel ${c3.cancel}; closed ${c3.closed}; stored ${JSON.stringify(c3.stored)}; setup lines ${JSON.stringify(c3.systemLine)}.`);

out.c1 = { how: c1.how, system: c1.system, open: c1.open, title: c1.title, storedBefore: c1.storedBefore, tabNames: Object.keys(c1.tabs), counts: Object.fromEntries(Object.entries(c1.tabs).map(([k, v]) => [k, typeof v === 'string' ? v : { sections: v.sections, fields: v.fields.length, buttons: v.buttons.length, definitions: v.definitions, expert: v.expert }])) };
out.c2 = c2; out.c3 = c3;
out.diagnostics = L.active.errors;
out.interactions = L.active.interactions.map(x => ({ n: x.number, error: x.error ?? null }));
return out;
