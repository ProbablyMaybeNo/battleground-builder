// M19-07 - Experiment runs and results. Source: ExperimentPanel.tsx (Run baseline / Run variant / Stop runs / Compare saved results /
// Export reproducible experiment; results dialog "Experiment results": "{n} completed pairs · {m} excluded pairs", notes, metrics table;
// details "Wins, draws and confidence intervals", "Distributions, sample sizes and uncertainty", "Excluded runs and reasons",
// "Underlying results and action effectiveness" > "Seed N" > "Replay baseline, seed N"; selects "Heatmap version", "Heatmap activity",
// "Heatmap elevation"; svg aria-label "<kind> heatmap"; "Trace activity to recorded runs" > "Cell x:y: n events" > "Run <id> · action S ·
// height Z" -> onReplay(runId) only (S6: PHASE3-QUICKSTART line 37 says it seeks to the listed action); Export analysis JSON / CSV).
// Pairs count only when both runs finished (compareObservations), so the recorded setup saves a 12-seed damage experiment.
if (L.active) return { aborted: 'mission active: ' + L.active.id };
const fs = await import('node:fs');
const out = {};
const NAME = 'QA Exp M19-07';
const EP = () => P.locator('details.simulation-runs').filter({ has: P.locator('summary', { hasText: /^Controlled experiments$/ }) });
const RES = () => P.locator('dialog.authoring-dialog[open][aria-label="Experiment results"]');
const REP = () => P.locator('dialog.authoring-dialog[open][aria-label="Battle replay"]');
const fillIn = async (scope, l, v) => { const f = scope.locator(`[aria-label="${l}"]`); if ((await f.count()) !== 1 || !(await f.isVisible()) || !(await f.isEnabled())) return 'unavailable'; await f.fill(String(v)); await P.keyboard.press('Tab'); await P.waitForTimeout(200); return 'set'; };
const pickText = async (scope, l, text) => { const s = scope.locator(`select[aria-label="${l}"]`); if ((await s.count()) !== 1 || !(await s.isVisible()) || !(await s.isEnabled())) return 'unavailable'; const opts = await s.evaluate(e => [...e.options].map(o => ({ v: o.value, t: o.textContent }))); const o = opts.find(x => x.t === text); if (!o) return 'no option ' + text + ' in ' + JSON.stringify(opts.map(x => x.t)); await s.selectOption(o.v); await P.waitForTimeout(500); return 'chosen ' + text; };
const openIn = async (scope, text) => { const loc = scope.locator('summary').filter({ hasText: text }); for (let i = 0; i < await loc.count(); i++) { const s = loc.nth(i); if ((await s.textContent()) === text && await s.isVisible()) { if (!(await s.evaluate(e => e.parentElement.open))) { await L.click(s); await P.waitForTimeout(300); } return true; } } return false; };
const epStatus = () => P.evaluate(() => { const d = [...document.querySelectorAll('details.simulation-runs')].find(x => x.querySelector('summary')?.textContent === 'Controlled experiments'); return d?.querySelector('section.milestone-play > p[role="status"]')?.textContent?.trim() ?? null; });
const epState = () => P.evaluate(() => { const d = [...document.querySelectorAll('details.simulation-runs')].find(x => x.querySelector('summary')?.textContent === 'Controlled experiments'); if (!d) return null; return { saved: d.querySelector('select[aria-label="Saved experiment"]')?.selectedOptions[0]?.textContent ?? null, summary: [...d.querySelectorAll('section.milestone-play > p')].map(p => p.textContent).find(t => / change: /.test(t)) ?? null, buttons: Object.fromEntries([...d.querySelectorAll('section.milestone-play > div.automation-fields button')].map(b => [b.textContent.trim(), b.disabled ? 'disabled' : 'enabled'])), status: d.querySelector('section.milestone-play > p[role="status"]')?.textContent?.trim() ?? null }; });
const expRuns = () => P.evaluate((nm) => new Promise((resolve) => { const req = indexedDB.open('nexus.simulation-runs.v1'); req.onsuccess = () => { const db = req.result; const tx = db.transaction(['experiments', 'batches', 'runs'], 'readonly'); const e = tx.objectStore('experiments').getAll(); const r = tx.objectStore('runs').getAll(); tx.oncomplete = () => { const ex = e.result.map(x => x.value).find(x => x.name === nm); if (!ex) { resolve(null); db.close(); return; } const runs = r.result.map(x => x.value); const side = id => runs.filter(q => q.batchId === id).sort((a, c) => a.index - c.index).map(q => ({ seed: q.initial.seed, status: q.status, steps: q.checkpoint?.automation?.steps ?? 0, id: q.id, winner: q.checkpoint?.winner ?? null })); resolve({ id: ex.id, baseline: side(ex.baseline), variant: side(ex.variant) }); db.close(); }; }; req.onerror = () => resolve({ error: String(req.error) }); }), NAME);
const terminal = (runs) => Array.isArray(runs) && runs.length > 0 && runs.every(q => !['ready', 'running'].includes(q.status));
const brief = (runs) => runs?.map(q => q.seed + ':' + q.status + ':' + q.steps).join(' ');
const waitSide = async (side, maxMs) => { const t0 = Date.now(); let s = null; while (Date.now() - t0 < maxMs) { await P.waitForTimeout(2000); s = await expRuns(); if (terminal(s?.[side])) { const idle = await P.evaluate(() => { const d = [...document.querySelectorAll('details.simulation-runs')].find(x => x.querySelector('summary')?.textContent === 'Controlled experiments'); return [...(d?.querySelectorAll('section.milestone-play > div.automation-fields button') ?? [])].find(b => b.textContent.trim() === 'Run baseline')?.disabled === false; }); if (idle) break; } } return { ms: Date.now() - t0, runs: s?.[side] }; };
const resState = () => P.evaluate(() => { const d = document.querySelector('dialog[open][aria-label="Experiment results"]'); if (!d) return null; const b = d.querySelector('.simulation-review'); return { counts: b?.querySelector(':scope > p')?.textContent ?? null, notes: b?.querySelectorAll(':scope > p')[1]?.textContent ?? null, table: [...(b?.querySelectorAll('table tr') ?? [])].map(tr => [...tr.children].map(c => c.textContent).join(' | ')), summaries: [...(b?.querySelectorAll('details > summary') ?? [])].map(s => s.textContent) }; });
const heat = () => P.evaluate(() => { const d = document.querySelector('dialog[open][aria-label="Experiment results"]'); const svg = d?.querySelector('svg[role="img"]'); if (!svg) return null; const sel = l => { const e = d.querySelector(`select[aria-label="${l}"]`); return e ? e.selectedOptions[0]?.textContent + ' of ' + JSON.stringify([...e.options].map(o => o.textContent)) : null; }; return { label: svg.getAttribute('aria-label'), cells: [...svg.querySelectorAll('rect[fill="#ffad55"]')].map(r => r.getAttribute('x') + ',' + r.getAttribute('y') + '@' + Number(r.getAttribute('fill-opacity')).toFixed(2)).join(' '), text: svg.nextElementSibling?.textContent ?? null, version: sel('Heatmap version'), activity: sel('Heatmap activity'), elevation: sel('Heatmap elevation') }; });
const repState = () => P.evaluate(() => { const d = document.querySelector('dialog[open][aria-label="Battle replay"]'); if (!d) return null; return { action: [...d.querySelectorAll('label')].find(l => l.querySelector('input[aria-label="Replay action"]'))?.textContent.trim() ?? null, status: d.querySelector('p[role="status"]')?.textContent ?? null, alert: d.querySelector('[role="alert"]')?.textContent ?? null, h3: d.querySelector('.simulation-review > h3')?.textContent ?? null }; });
const waitRep = async () => { for (let i = 0; i < 40; i++) { await P.waitForTimeout(250); const s = await repState(); if (s && (s.action || s.alert)) return s; } return repState(); };
const downloads = () => fs.readdirSync(L.directory).filter(f => /\.(json|csv)$/.test(f) && !/report\.json$/.test(f));
const pre = await P.evaluate(() => document.querySelector('header small')?.textContent);
if (!['LIVE BATTLE', 'BOARD EDITOR'].includes(pre)) return { aborted: 'precondition', pre };

L.startMission('M19-07');

const c1 = {};
let r = await L.step(`Recorded setup: load the Summed roll-over reference battle with "Configure both teams for automation" ticked and save controlled experiment "${NAME}" (Battle rule damage 2, seeds 1-12). Then Run baseline and wait; Run variant, press Stop runs after about 2 s, then Run variant again and wait; Compare saved results and read the dialog`, 'Run baseline and Run variant complete (Stop runs halts one), and "Compare saved results" shows completed and excluded pairs and a metrics table', async () => {
  await h.ensurePanel('Battle panel'); await P.waitForTimeout(500);
  await openRefs();
  const box = bp().locator('label', { hasText: /^Configure both teams for automation$/ }).locator('input[type="checkbox"]');
  if ((await box.count()) === 1 && await box.isVisible() && !(await box.isChecked())) { await L.click(box); await P.waitForTimeout(200); }
  c1.load = await press(bp().locator('button', { hasText: /^Load Summed roll-over$/ })); await P.waitForTimeout(1500);
  c1.sector = await P.evaluate(() => document.querySelector('header')?.textContent?.match(/SECTOR (.*?)Select/)?.[1] ?? null);
  await openIn(bp(), 'Controlled experiments'); await openIn(EP(), 'Create an experiment');
  c1.create = [await fillIn(EP(), 'Experiment name', NAME), await fillIn(EP(), 'Experiment seeds', '1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12'), await pickText(EP(), 'Experiment change', 'Battle rule'), await pickText(EP(), 'Experiment field', 'damage'), await fillIn(EP(), 'Variant value', 2)];
  c1.save = await press(EP().locator('button', { hasText: /^Save controlled experiment$/ })); await P.waitForTimeout(1200);
  c1.ready = await epState();
  if (c1.ready?.saved !== NAME) return;
  c1.runBaseline = await press(EP().locator('button', { hasText: /^Run baseline$/ })); await P.waitForTimeout(1500);
  c1.baselineRunning = await epState();
  c1.baseline = await waitSide('baseline', 480000); c1.baselineDone = await epState();
  c1.runVariant = await press(EP().locator('button', { hasText: /^Run variant$/ }));
  for (let i = 0; i < 50; i++) { const v = (await expRuns())?.variant ?? []; if (v.some(q => q.status === 'running' || q.steps > 0)) { c1.stopAt = brief(v); break; } await P.waitForTimeout(200); }
  c1.stop = await press(EP().locator('button', { hasText: /^Stop runs$/ })); await P.waitForTimeout(2500);
  c1.afterStop = { state: await epState(), runs: brief((await expRuns())?.variant) };
  c1.runVariant2 = await press(EP().locator('button', { hasText: /^Run variant$/ })); await P.waitForTimeout(1500);
  c1.variant = await waitSide('variant', 480000); c1.variantDone = await epState();
  c1.compare = await press(EP().locator('button', { hasText: /^Compare saved results$/ }));
  for (let i = 0; i < 40; i++) { await P.waitForTimeout(500); if (await resState()) break; }
  c1.results = await resState();
});
L.observe(`Load ${c1.load} (${c1.sector}); create ${JSON.stringify(c1.create)}; save ${c1.save}: ${JSON.stringify(c1.ready)}. Run baseline ${c1.runBaseline}: ${JSON.stringify(c1.baselineRunning)}; finished after ${c1.baseline?.ms} ms: ${brief(c1.baseline?.runs)}; ${JSON.stringify(c1.baselineDone)}. Run variant ${c1.runVariant}; first activity ${c1.stopAt}; Stop runs ${c1.stop}: ${JSON.stringify(c1.afterStop)}. Run variant again ${c1.runVariant2}; finished after ${c1.variant?.ms} ms: ${brief(c1.variant?.runs)}; ${JSON.stringify(c1.variantDone)}. Compare ${c1.compare}: ${JSON.stringify(c1.results)}.`);

const c2 = {};
r = await L.step('In "Experiment results": open Wins, draws and confidence intervals; Distributions, sample sizes and uncertainty; Excluded runs and reasons; Underlying results > first seed > "Replay baseline, seed N" (read, then close the replay); then change Heatmap version, activity and elevation and read the SVG after each', 'The wins/CI, distributions, exclusions and per-seed replay buttons open; heatmap version, activity and elevation selects change the SVG', async () => {
  if (!(await resState())) return;
  const pre = (t) => P.evaluate((text) => { const d = document.querySelector('dialog[open][aria-label="Experiment results"]'); const det = [...(d?.querySelectorAll('details') ?? [])].find(x => x.querySelector(':scope > summary')?.textContent === text); return det ? { open: det.open, pre: det.querySelector('pre')?.textContent?.slice(0, 900) ?? null, lines: [...det.querySelectorAll(':scope > p')].map(p => p.textContent) } : null; }, t);
  for (const t of ['Wins, draws and confidence intervals', 'Distributions, sample sizes and uncertainty', 'Excluded runs and reasons', 'Underlying results and action effectiveness']) { await openIn(RES(), t); }
  c2.wins = await pre('Wins, draws and confidence intervals'); c2.dist = await pre('Distributions, sample sizes and uncertainty'); c2.excluded = await pre('Excluded runs and reasons');
  const seedSums = RES().locator('details > summary').filter({ hasText: /^Seed \d+$/ });
  c2.seedCount = await seedSums.count();
  if (c2.seedCount > 0) {
    const first = seedSums.first(); c2.seed = await first.textContent();
    if (await first.isVisible() && !(await first.evaluate(e => e.parentElement.open))) { await L.click(first); await P.waitForTimeout(300); }
    const n = c2.seed.replace('Seed ', '');
    c2.replayBtn = await press(RES().locator('button', { hasText: new RegExp('^Replay baseline, seed ' + n + '$') }));
    c2.replay = await waitRep();
    c2.expectedSteps = (await expRuns())?.baseline?.find(q => String(q.seed) === n)?.steps;
    c2.replayClose = await press(REP().locator('button[aria-label="Close Battle replay"]')); await P.waitForTimeout(600);
    c2.afterReplay = { replayOpen: !!(await repState()), resultsOpen: !!(await resState()) };
  }
  c2.heat = [];
  const rec = async (label) => c2.heat.push({ label, ...(await heat()) });
  await rec('initial');
  c2.v1 = await pickText(RES(), 'Heatmap version', 'Variant'); await rec('version Variant');
  c2.v2 = await pickText(RES(), 'Heatmap version', 'Baseline'); await rec('version Baseline');
  c2.a1 = await pickText(RES(), 'Heatmap activity', 'Casualties'); await rec('activity Casualties');
  c2.a2 = await pickText(RES(), 'Heatmap activity', 'Newly contested objectives'); await rec('activity Newly contested objectives');
  c2.a3 = await pickText(RES(), 'Heatmap activity', 'Movement arrivals'); await rec('activity Movement arrivals');
  const elevOpts = await P.evaluate(() => [...(document.querySelector('dialog[open][aria-label="Experiment results"] select[aria-label="Heatmap elevation"]')?.options ?? [])].map(o => o.textContent));
  c2.elevOpts = elevOpts;
  if (elevOpts.length > 1) { c2.e1 = await pickText(RES(), 'Heatmap elevation', elevOpts[1]); await rec('elevation ' + elevOpts[1]); c2.e2 = await pickText(RES(), 'Heatmap elevation', 'All elevations'); await rec('elevation All'); }
});
L.observe(`Wins ${JSON.stringify(c2.wins)}. Distributions ${JSON.stringify(c2.dist)}. Excluded ${JSON.stringify(c2.excluded)}. Seeds listed ${c2.seedCount}; ${c2.seed}: replay ${c2.replayBtn} ${JSON.stringify(c2.replay)} (stored baseline steps ${c2.expectedSteps}); close ${c2.replayClose} ${JSON.stringify(c2.afterReplay)}. Heatmap selects ${[c2.v1, c2.v2, c2.a1, c2.a2, c2.a3, c2.e1, c2.e2].join(' / ')}; elevation options ${JSON.stringify(c2.elevOpts)}. States ${JSON.stringify(c2.heat)}.`);

const c3 = {};
r = await L.step('Heatmap (Baseline, Movement arrivals, All elevations): open "Trace activity to recorded runs", open the first cell, press a trace button whose listed action is above 1 and read the replay position; close the replay; then Export analysis JSON, Export analysis CSV, close the results, and Export reproducible experiment; read the downloaded files', 'A heatmap trace button opens replay at the listed action per PHASE3-QUICKSTART (record the actual position); Export analysis JSON and CSV and Export reproducible experiment download', async () => {
  if (!(await resState())) return;
  await openIn(RES(), 'Trace activity to recorded runs');
  const cells = RES().locator('details > summary').filter({ hasText: /^Cell / });
  c3.cells = await cells.count();
  if (c3.cells > 0) {
    const cell = cells.first(); c3.cell = await cell.textContent();
    if (await cell.isVisible() && !(await cell.evaluate(e => e.parentElement.open))) { await L.click(cell); await P.waitForTimeout(300); }
    const btns = cell.locator('xpath=..').locator('button');
    const texts = await btns.evaluateAll(b => b.map(x => x.textContent));
    c3.buttons = texts.slice(0, 6);
    let idx = texts.findIndex(t => Number(t.match(/ · action (\d+) · /)?.[1]) > 1); if (idx < 0) idx = 0;
    c3.chosen = texts[idx];
    const m = c3.chosen?.match(/^Run (.+) · action (\d+) · height/);
    c3.listed = m ? { runId: m[1], step: Number(m[2]) } : null;
    c3.trace = await press(btns.nth(idx));
    c3.replay = await waitRep();
    const runs = await expRuns(); c3.runSteps = [...(runs?.baseline ?? []), ...(runs?.variant ?? [])].find(q => q.id === c3.listed?.runId)?.steps;
    c3.replayClose = await press(REP().locator('button[aria-label="Close Battle replay"]')); await P.waitForTimeout(600);
  }
  const before = new Set(downloads());
  c3.json = await press(RES().locator('button', { hasText: /^Export analysis JSON$/ })); await P.waitForTimeout(1500);
  c3.csv = await press(RES().locator('button', { hasText: /^Export analysis CSV$/ })); await P.waitForTimeout(1500);
  c3.closeResults = await press(RES().locator('button[aria-label="Close Experiment results"]')); await P.waitForTimeout(600);
  c3.archive = await press(EP().locator('button', { hasText: /^Export reproducible experiment$/ })); await P.waitForTimeout(3000);
  c3.files = downloads().filter(f => !before.has(f));
  c3.fileInfo = c3.files.map(f => { const raw = fs.readFileSync(L.directory + '/' + f, 'utf8'); if (/\.csv$/.test(f)) { const lines = raw.trim().split(/\r?\n/); return { f, rows: lines.length, header: lines[0].slice(0, 200), first: lines[1]?.slice(0, 200) ?? null }; } const j = JSON.parse(raw); return { f, bytes: raw.length, keys: Object.keys(j), schema: j.schema ?? null, pairs: j.pairs?.length, excluded: j.excluded?.length, archives: j.archives?.length, archiveRuns: j.archives?.map(a => a.runs?.length) }; });
  c3.status = await epStatus();
});
L.observe(`Trace cells ${c3.cells}; ${c3.cell}; buttons ${JSON.stringify(c3.buttons)}; pressed "${c3.chosen}" (${c3.trace}); listed ${JSON.stringify(c3.listed)}; replay opened at ${JSON.stringify(c3.replay)} (run has ${c3.runSteps} steps); close ${c3.replayClose}. Export JSON ${c3.json}, CSV ${c3.csv}; close results ${c3.closeResults}; Export reproducible experiment ${c3.archive}. New files ${JSON.stringify(c3.fileInfo)}. Status "${c3.status}".`);

out.c1 = c1; out.c2 = c2; out.c3 = c3;
out.diagnostics = L.active.errors;
out.interactions = L.active.interactions.map(x => ({ n: x.number, error: x.error ?? null }));
return out;
