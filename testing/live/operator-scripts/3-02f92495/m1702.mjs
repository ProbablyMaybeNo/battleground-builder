// M17-02 - Importing battles. Source: combat.importBattle (runtime JSON -> validateBattleRuntime; phase2 bundle ->
// parsePhase2Bundle -> bundle.runtime or startBattle(setup, rules, 42)); parsePhase2Bundle refusals ("Phase 2 bundle
// is not valid JSON.", "Expected a version 1 Phase 2 bundle.", manifest/rules/runtime mismatch messages).
// Files: M17-01B exports in the run folder; bad files written to the scratchpad.
if (L.active) return { aborted: 'mission active: ' + L.active.id };
const fs = await import('node:fs'); const path = await import('node:path');
const SP = 'C:/Users/Admin/AppData/Local/Temp/claude/D--AI-Workstation-Battleground-builder/02f92495-899e-49be-a155-e4fc77b77c8d/scratchpad';
const RUN = L.directory;
const FILES = { runtime: path.join(RUN, '1789777235593-nexus-battle.json'), bundle: path.join(RUN, '1789777275674-phase-2-scenario-package.nexus.phase2.json'), template: path.join(RUN, '1789777280681-phase-2-scenario-package.nexus.phase2.json') };
for (const [k, f] of Object.entries(FILES)) if (!fs.existsSync(f)) return { aborted: 'missing ' + k };
const BAD = { malformed: SP + '/m1702-malformed.json', wrongSchema: SP + '/m1702-wrong-schema.json', mismatched: SP + '/m1702-mismatched.nexus.phase2.json' };
fs.writeFileSync(BAD.malformed, '{ "schema": "nexus.phase2_bundle", "version": 1, ');
fs.writeFileSync(BAD.wrongSchema, JSON.stringify({ schema: 'nexus.not-a-battle', version: 1, note: 'valid JSON, wrong schema' }));
{ const b = JSON.parse(fs.readFileSync(FILES.bundle, 'utf8')); b.runtime.setup.board.name = 'Tampered board name'; fs.writeFileSync(BAD.mismatched, JSON.stringify(b)); }
const out = {};
const fp = () => P.evaluate(() => { const c = document.querySelector('aside[id^="workspace-panel-"] section[aria-label="Combat controls"]'); if (!c) return { brand: document.querySelector('header small')?.textContent ?? null }; const latest = [...c.querySelectorAll('details')].find(d => /^Latest event/.test(d.querySelector('summary')?.textContent ?? '')); return { brand: document.querySelector('header small')?.textContent ?? null, sector: document.querySelector('header')?.textContent?.match(/SECTOR (.*?)Select/)?.[1] ?? null, header: document.querySelector('aside[id^="workspace-panel-"] .section-label')?.textContent ?? null, log: [...c.querySelectorAll('summary')].map(x => x.textContent).find(t => /^Full event log/.test(t)) ?? null, latest: latest?.querySelector('summary')?.textContent ?? null, latestDetails: latest ? [...latest.querySelectorAll('p, li')].map(p => p.textContent).slice(0, 3) : null, msgs: [...c.querySelectorAll(':scope > p[role="alert"], :scope > p[role="status"]')].map(p => (p.getAttribute('role') === 'alert' ? 'ALERT: ' : 'STATUS: ') + p.textContent.trim()) }; });
const importFile = async (file) => {
  const live = (await P.evaluate(() => document.querySelector('header small')?.textContent)) === 'LIVE BATTLE';
  await openSummaryIn(bp(), live ? 'Battle files and examples' : 'Demos and saved battles');
  const btn = bp().locator('button', { hasText: /^Import battle$/ });
  if ((await btn.count()) !== 1 || !(await btn.isVisible())) return 'import button not visible';
  const [fc] = await Promise.all([P.waitForEvent('filechooser', { timeout: 8000 }), L.click(btn)]); await fc.setFiles(file); await P.waitForTimeout(1800); return 'chosen';
};
const pre = await P.evaluate(() => document.querySelector('header small')?.textContent);
if (pre !== 'LIVE BATTLE') return { aborted: 'precondition: expected the live QA Portable Battle B', pre };

L.startMission('M17-02');

const c1 = {};
let r = await L.step('Import battle with the exported runtime JSON (1789777235593-nexus-battle.json); then with the portable bundle (…phase-2-scenario-package.nexus.phase2.json, with runtime); then with the template-only bundle (no runtime)', 'Runtime JSON and bundle are accepted; the template starts a fresh battle with seed 42', async () => {
  c1.before = await fp();
  c1.runtime = { import: await importFile(FILES.runtime), after: await fp() };
  c1.bundle = { import: await importFile(FILES.bundle), after: await fp() };
  c1.template = { import: await importFile(FILES.template), after: await fp() };
});
L.observe(`Before ${JSON.stringify(c1.before)}. Runtime JSON: ${JSON.stringify(c1.runtime)}. Portable bundle: ${JSON.stringify(c1.bundle)}. Template bundle: ${JSON.stringify(c1.template)}.`);

const c2 = [];
r = await L.step('With the template battle current, Import battle with a malformed JSON file, a valid JSON file with the wrong schema, and a portable bundle whose runtime board name was changed (mismatched); read the message and the current battle before and after each', 'Each bad file is refused with a readable message and the current battle is unchanged', async () => {
  for (const [k, f] of Object.entries(BAD)) { const before = await fp(); const st = await importFile(f); const after = await fp(); c2.push({ kind: k, import: st, before, after, unchanged: JSON.stringify({ ...before, msgs: null }) === JSON.stringify({ ...after, msgs: null }) }); }
});
L.observe(c2.map(x => `${x.kind}: ${x.import}; messages ${JSON.stringify(x.after.msgs)}; state ${x.unchanged ? 'unchanged' : 'CHANGED ' + JSON.stringify({ before: x.before, after: x.after })}`).join(' || '));

out.c1 = c1; out.c2 = c2;
out.diagnostics = L.active.errors;
out.interactions = L.active.interactions.map(x => ({ n: x.number, error: x.error ?? null }));
return out;
