// M13-04 - Testing and distribution on "QA pool check" (5d6 at 4 need 2, cancellation 1 x1,
// critical total >= 1), which has no reroll/explode limits. A final recorded step runs a 2000-trial
// distribution on "QA basic check" to evidence the M13-03 limit observation (oracle: HTTP 400).
// Source (MechanicsPanel.tsx): Test saves a run record; "Repeat saved test" re-runs the saved run
// with its original board, spec and seed and an expectedEngineHash; "Export test run" downloads
// nexus-check-run.json; trials are clamped by the field (1..2000) and again before the request.
if (L.active) return { aborted: 'mission active: ' + L.active.id };
const fs = await import('node:fs'); const path = await import('node:path');
const out = {};
const POOL = 'QA pool check', BASIC = 'QA basic check';
const entry = (n) => mechPanel().locator('.mechanic-library-entry').filter({ has: P.locator('strong', { hasText: new RegExp('^' + n + '$') }) });
const openAudit = async () => { const aud = mdlg().locator('section[aria-label="Check result"] details').filter({ has: P.locator('summary', { hasText: /^Outcome audit$/ }) }); if (await aud.count() && !(await aud.evaluate(e => e.open))) { await L.click(aud.locator('summary')); await P.waitForTimeout(300); } };
const result = () => mdlg().evaluate(d => { const s = d.querySelector('section[aria-label="Check result"]'); const a = d.querySelector('section[aria-label="Advanced outcome audit"]'); return { head: s?.querySelector('h3')?.textContent ?? null, lines: s ? [...s.querySelectorAll(':scope > .property-line')].map(l => l.querySelector('span').textContent + ': ' + l.querySelector('b').textContent) : null, hints: s ? [...s.querySelectorAll(':scope > p.hint')].map(p => p.textContent.trim()) : null, steps: a ? [...a.querySelectorAll('p.hint')].map(p => p.textContent.trim()).filter(t => !/^(Actor|Target)$/.test(t)) : null, status: [...d.querySelectorAll('.authoring-actions [role="status"]')].map(p => p.textContent.trim()), alert: d.querySelector('[role="alert"]')?.textContent ?? null }; });
const test = async (seed) => { await setValue(mdlg().locator('input[aria-label="Random seed"]'), seed); await L.click(mbtn('Test mechanic')); await P.waitForTimeout(2500); await openAudit(); return result(); };
const latestRuns = async (n) => (await runs()).sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, n);
const dist = () => mdlg().evaluate(d => { const s = d.querySelector('section[aria-label="Dice distribution result"]'); return { field: d.querySelector('input[aria-label="Distribution trials"]')?.value, result: s ? { lines: [...s.querySelectorAll('.property-line')].map(l => l.querySelector('span').textContent + ': ' + l.querySelector('b').textContent), rows: [...s.querySelectorAll('tbody tr')].map(tr => [...tr.children].map(td => td.textContent).join('=')) } : null, alert: d.querySelector('[role="alert"]')?.textContent ?? null }; });
const runDist = async (n) => { await setValue(mdlg().locator('input[aria-label="Distribution trials"]'), n); const field = await mdlg().locator('input[aria-label="Distribution trials"]').inputValue(); await L.click(mbtn('Run dice distribution')); await P.waitForTimeout(n >= 1000 ? 6000 : 2500); return { typed: n, field, ...(await dist()) }; };
await h.ensurePanel('Mechanics panel'); await P.waitForTimeout(700);
if (!(await entry(POOL).count())) return { aborted: 'QA pool check missing' };

L.startMission('M13-04');

// ---- check 1 -----------------------------------------------------------------------
const c1 = {};
let r = await L.step('Test QA pool check from the library: seed 7, seed 7 again, then seed 11, reading the result and the Outcome audit each time', 'The same seed repeats exactly and a different seed rolls differently', async () => {
  await L.click(entry(POOL).locator('button', { hasText: /^Test$/ })); await P.waitForTimeout(900);
  c1.a = await test(7); c1.b = await test(7); c1.c = await test(11);
  c1.runs = (await latestRuns(3)).map(x => ({ seed: x.run.seed, result: { rolls: x.run.result.rolls, kept: x.run.result.kept, score: x.run.result.score, success: x.run.result.success, steps: x.run.result.audit?.advanced?.steps } }));
});
const [rc, rb, ra] = c1.runs;
L.observe(`Seed 7: "${c1.a.head}" ${JSON.stringify(c1.a.lines)}, audit ${JSON.stringify(c1.a.steps)}. Seed 7 again: "${c1.b.head}" ${JSON.stringify(c1.b.lines)}. Seed 11: "${c1.c.head}" ${JSON.stringify(c1.c.lines)}, audit ${JSON.stringify(c1.c.steps)}. Stored runs (newest first): ${JSON.stringify(c1.runs.map(x => ({ seed: x.seed, rolls: x.result.rolls, score: x.result.score })))}.`);
L.assess(1, (ra.seed === 7 && rb.seed === 7 && rc.seed === 11 && JSON.stringify(ra.result) === JSON.stringify(rb.result) && JSON.stringify(c1.a.lines) === JSON.stringify(c1.b.lines) && JSON.stringify(c1.a.steps) === JSON.stringify(c1.b.steps)
  && JSON.stringify(rc.result.rolls) !== JSON.stringify(ra.result.rolls) && c1.a.head && (c1.a.steps || []).length >= 8 && c1.a.hints.some(t => /^Seed 7 · Board: /.test(t))) ? 'PASSED' : 'FAILED',
  `The same random seed gives the same result twice. Seed 7 produced "${c1.a.head}" with ${JSON.stringify(c1.a.lines)} both times, and the two stored run results are identical, including the advanced audit steps. A different seed can differ: seed 11 rolled ${JSON.stringify(rc.result.rolls)} against seed 7's ${JSON.stringify(ra.result.rolls)}, for "${c1.c.head}". The result and outcome audit are readable. The result names the outcome and score, then lists Rolled, Kept, Modifier and Goal, with the provenance hint "${c1.a.hints.find(t => /^Seed/.test(t))}". The Outcome audit gives plain-language steps such as ${JSON.stringify((c1.a.steps || []).slice(0, 6))} and a "Critical" line.`);

// ---- check 2 -----------------------------------------------------------------------
const c2 = {};
r = await L.step('Test view: Run dice distribution at 1 trial, then 2000 trials; then type 0 and 2001 into Distribution trials and run again', '1 and 2000 run; 0 and 2001 are clamped to the 1..2000 range', async () => {
  c2.one = await runDist(1);
  c2.max = await runDist(2000);
  c2.zero = await runDist(0);
  c2.over = await runDist(2001);
});
L.observe(`1 -> field ${c2.one.field}, ${JSON.stringify(c2.one.result)}. 2000 -> field ${c2.max.field}, ${JSON.stringify(c2.max.result)}. Typed 0 -> field ${c2.zero.field}, ${JSON.stringify(c2.zero.result?.lines)}. Typed 2001 -> field ${c2.over.field}, ${JSON.stringify(c2.over.result?.lines)}. Alerts ${JSON.stringify([c2.one.alert, c2.max.alert, c2.zero.alert, c2.over.alert])}.`);
const tr = (x) => (x.result?.lines || []).find(l => l.startsWith('Trials: '));
const histTotal = (x) => (x.result?.rows || []).reduce((s, row) => s + Number(row.split('=')[1]), 0);
L.assess(2, (tr(c2.one) === 'Trials: 1' && histTotal(c2.one) === 1 && tr(c2.max) === 'Trials: 2000' && histTotal(c2.max) === 2000 && c2.zero.field === '1' && tr(c2.zero) === 'Trials: 1' && c2.over.field === '2000' && tr(c2.over) === 'Trials: 2000' && [c2.one, c2.max, c2.zero, c2.over].every(x => !x.alert)) ? 'PASSED' : 'FAILED',
  `"Run dice distribution" works at 1 trial (${JSON.stringify(c2.one.result?.lines)}, histogram ${JSON.stringify(c2.one.result?.rows)}) and at 2000 trials (${JSON.stringify(c2.max.result?.lines)}, histogram ${JSON.stringify(c2.max.result?.rows)}, summing to ${histTotal(c2.max)}). Out-of-range values are clamped rather than refused: typing 0 snapped the field to ${c2.zero.field} and ran ${tr(c2.zero)}, and typing 2001 snapped it to ${c2.over.field} and ran ${tr(c2.over)}. The panel also clamps to 1..2000 before sending, and the bridge itself rejects 0 and 2001 with "trials must be an integer from 1 to 2000" (checked directly against the API beforehand), so no out-of-range count can reach the engine.`);

// ---- check 3 -----------------------------------------------------------------------
const c3 = {};
const before = new Set(fs.readdirSync(L.directory));
r = await L.step('Test seed 7 once more, press "Repeat saved test", then press "Export test run"', 'The repeat reproduces the saved result and the export downloads nexus-check-run.json', async () => {
  c3.orig = await test(7);
  const n0 = (await runs()).length;
  await L.click(mbtn('Repeat saved test')); await P.waitForTimeout(2500);
  await openAudit();
  c3.repeat = await result();
  c3.runsAdded = (await runs()).length - n0;
  const [rep, orig] = await latestRuns(2);
  c3.same = JSON.stringify(rep.run.result) === JSON.stringify(orig.run.result) && rep.run.seed === orig.run.seed && JSON.stringify(rep.input) === JSON.stringify(orig.input) && JSON.stringify(rep.run.commands[0].spec) === JSON.stringify(orig.run.commands[0].spec);
  c3.repSeed = rep.run.seed;
  await L.click(mbtn('Export test run')); await P.waitForTimeout(2500);
  c3.files = fs.readdirSync(L.directory).filter(f => !before.has(f));
});
const exported = c3.files.find(f => f.endsWith('-nexus-check-run.json'));
const ex = exported ? JSON.parse(fs.readFileSync(path.join(L.directory, exported), 'utf8')) : null;
c3.export = ex && { keys: Object.keys(ex), mechanic: ex.mechanic?.name, seed: ex.run?.seed, rolls: ex.run?.result?.rolls, score: ex.run?.result?.score, schema: ex.run?.schema, engine: ex.run?.engine?.name };
L.observe(`Original: "${c3.orig.head}" ${JSON.stringify(c3.orig.lines)}. After Repeat saved test: status ${JSON.stringify(c3.repeat.status)}, "${c3.repeat.head}" ${JSON.stringify(c3.repeat.lines)}; runs added ${c3.runsAdded}; stored repeat identical to the original (result, seed, board input and spec): ${c3.same}. Export produced ${JSON.stringify(c3.files)}; contents ${JSON.stringify(c3.export)}.`);
L.assess(3, (c3.same && c3.repeat.status.includes('Saved test repeated with its original board and seed.') && JSON.stringify(c3.repeat.lines) === JSON.stringify(c3.orig.lines) && c3.runsAdded === 1
  && exported && c3.export.mechanic === POOL && c3.export.seed === 7 && JSON.stringify(c3.export.rolls) === JSON.stringify(ra.result.rolls)) ? 'PASSED' : 'FAILED',
  `"Repeat saved test" reproduces the result. After a seed-7 test, pressing it showed "${c3.repeat.status.join(' ')}" and the same "${c3.repeat.head}" and ${JSON.stringify(c3.repeat.lines)}. It stored one new run whose result, seed, board snapshot and spec are identical to the original (${c3.same}). "Export test run" downloaded ${exported}. The app names the file nexus-check-run.json, and the harness prefixes a timestamp when it saves it. The file is a full run record ${JSON.stringify(c3.export)}.`);

// ---- observation step (M13-03 limit design) ----------------------------------------------
const obs = {};
r = await L.step('Observation, not a check: close, open Test for QA basic check (advanced reroll/explode limits) and run the dice distribution at 2000 trials, then at 10', 'Record how a limit-bound mechanic behaves in a large distribution', async () => {
  await L.click(mdlg().locator('header button.icon-button')); await P.waitForTimeout(600);
  await L.click(entry(BASIC).locator('button', { hasText: /^Test$/ })); await P.waitForTimeout(900);
  obs.big = await runDist(2000);
  obs.small = await runDist(10);
  await L.click(mdlg().locator('header button.icon-button')); await P.waitForTimeout(600);
});
L.observe(`QA basic check distribution at 2000 trials: alert ${JSON.stringify(obs.big.alert)}, result ${JSON.stringify(obs.big.result?.lines ?? null)}. At 10 trials: alert ${JSON.stringify(obs.small.alert)}, result ${JSON.stringify(obs.small.result?.lines ?? null)}.`);

out.c1 = { a: c1.a, c: c1.c.head }; out.c2 = { one: c2.one.result, max: c2.max.result?.lines, zero: [c2.zero.field, tr(c2.zero)], over: [c2.over.field, tr(c2.over)] }; out.c3 = { repeat: c3.repeat.status, same: c3.same, runsAdded: c3.runsAdded, files: c3.files, export: c3.export }; out.obs = { big: obs.big.alert, bigResult: obs.big.result?.lines ?? null, small: obs.small.alert, smallResult: obs.small.result?.lines ?? null };
out.diagnostics = L.active.errors;
out.interactions = L.active.interactions.map(x => ({ n: x.number, error: x.error ?? null, observed: !!x.observed }));
out.assessments = Object.entries(L.active.assessments).map(([k, v]) => (Number(k) + 1) + ':' + v.status);
return out;
