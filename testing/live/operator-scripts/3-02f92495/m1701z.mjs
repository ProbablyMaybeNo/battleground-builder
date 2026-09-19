// M17-01B - second re-run (M17-01A BLOCKED by D9). Environment reset: nexus.manual-mechanics.v1 removed beforehand.
// UI-started battle and the portable save checks. All reads are null-safe document queries.
if (L.active) return { aborted: 'mission active: ' + L.active.id };
if (await P.evaluate(() => localStorage.getItem('nexus.manual-mechanics.v1') !== null)) return { aborted: 'saved system still present' };
L.startMission('M17-01B');
const coords = await import('file:///C:/Users/Admin/AppData/Local/Temp/claude/D--AI-Workstation-Battleground-builder/02f92495-899e-49be-a155-e4fc77b77c8d/scratchpad/coords2.mjs?v=1402');
const fs = await import('node:fs'); const path = await import('node:path');
const cal = ctx.vars.cal14; const scr = (x, y) => coords.screenFor(cal, x, y);
const out = {};
const clickAt = async (x, y) => { const s = scr(x, y); await P.mouse.move(s.sx, s.sy, { steps: 12 }); await P.waitForTimeout(300); await P.mouse.down(); await P.waitForTimeout(60); await P.mouse.up(); await P.waitForTimeout(800); };
const downloads = () => fs.readdirSync(L.directory).filter(f => /\.json$/.test(f) && !/report\.json$/.test(f));
const canon = (v) => JSON.stringify(v, (k, x) => x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.keys(x).sort().map(key => [key, x[key]])) : x);
const snap = () => P.evaluate(() => { const c = document.querySelector('aside[id^="workspace-panel-"] section[aria-label="Combat controls"]'); if (!c) return { live: null }; const log = [...c.querySelectorAll('summary')].map(x => x.textContent).find(t => /^Full event log/.test(t)) ?? null; return { header: document.querySelector('aside[id^="workspace-panel-"] .section-label')?.textContent ?? null, log, msgs: [...c.querySelectorAll(':scope > p[role="alert"], :scope > p[role="status"]')].map(p => p.textContent.trim()) }; });
const exportRuntime = async (tag) => { const before = new Set(downloads()); const st = await press(cc().locator('button', { hasText: /^Export$/ })); await P.waitForTimeout(2000); const f = downloads().filter(x => !before.has(x)); return { tag, press: st, files: f, json: f.length === 1 ? JSON.parse(fs.readFileSync(path.join(L.directory, f[0]), 'utf8')) : null }; };
const portable = async (label) => { await openSummaryIn(cc(), 'Battle files and examples'); await openSummaryIn(cc(), 'Portable saves and recovery'); const st = await press(cc().locator('button', { hasText: new RegExp('^' + label + '$') })); await P.waitForTimeout(1200); return st; };
const endTurn = async () => press(cc().locator('button', { hasText: /^End turn$/ }));

let r = await L.step('Recorded setup (after the documented removal of the saved game system nexus.manual-mechanics.v1): Back to board editor, leaving the D9-blocked setup; Battle panel: select Team Bravo + QA Squad Team, name "QA Portable Battle", Begin setup; deploy QA Squad Team at 10,22 / 12,22 / 14,22 / 16,22 and Team Bravo at 10,25 / 12,25 / 14,25 / 16,25; Rules & play: Whole team, Seed 7; Start battle; End turn once', 'A UI-started live battle (with its Phase 2 package) with a few events', async () => {
  const back = P.locator('button', { hasText: /^Back to board editor$/ });
  for (let i = 0; i < await back.count(); i++) if (await back.nth(i).isVisible()) { await L.click(back.nth(i)); await P.waitForTimeout(900); break; }
  await h.ensurePanel('Battle panel'); await P.waitForTimeout(700);
  const teamBtn = (n) => bp().locator('.entity-list button').filter({ hasText: new RegExp('^' + n + '\\d+ units') });
  for (const [n, want] of [['Faction team', false], ['Team Alpha', false], ['Team Bravo', true], ['QA Squad Team', true], ['QA Squad Team Copy', false]]) { const b = teamBtn(n); if ((await b.count()) === 1 && ((await b.getAttribute('aria-pressed')) === 'true') !== want) { await L.click(b); await P.waitForTimeout(250); } }
  await setValue(bp().locator('textarea[aria-label="Battle name"]'), 'QA Portable Battle B');
  out.begin = await press(bp().locator('button', { hasText: /^Begin setup$/ })); await P.waitForTimeout(1200);
  const roster = await bp().evaluate(a => [...a.querySelectorAll('.deployment-roster button')].map(b => b.querySelector('span:not(.color-dot)')?.childNodes[0]?.textContent));
  const qa = roster.map((t, i) => [t, i]).filter(([t]) => t === 'QA Squad Team').map(([, i]) => i), bravo = roster.map((t, i) => [t, i]).filter(([t]) => t === 'Team Bravo').map(([, i]) => i);
  const cells = [[10, 22], [12, 22], [14, 22], [16, 22], [10, 25], [12, 25], [14, 25], [16, 25]];
  const want = new Map([...qa.map((i, k) => [i, cells[k]]), ...bravo.map((i, k) => [i, cells[4 + k]])]);
  for (const [i, [x, y]] of want) { await L.click(bp().locator('.deployment-roster button').nth(i)); await P.waitForTimeout(250); await press(bp().locator('section[aria-label="Selected unit"] button', { hasText: /Arm placement/ })); await clickAt(x, y); }
  out.roster = await bp().evaluate(a => [...a.querySelectorAll('.deployment-roster button')].map(b => b.textContent.trim().replace(/\s+/g, ' ')));
  out.misplaced = out.roster.map((t, i) => { const w = want.get(i); const m = /Placed · ([\d.]+), ([\d.]+)/.exec(t); return w && !(m && Number(m[1]) === w[0] + 0.5 && Number(m[2]) === w[1] + 0.5) ? t : null; }).filter(Boolean);
  if (out.misplaced.length) return;
  await L.click(bp().locator('nav[aria-label="Battle setup views"] button', { hasText: /Rules & play/ })); await P.waitForTimeout(500);
  out.system = await P.evaluate(() => [...document.querySelectorAll('section[aria-label="Battle start"] .property-line')].map(p => p.textContent).filter(t => /^System|^Definitions/.test(t)));
  await cs().locator('select[aria-label="Turn structure"]').selectOption('team');
  await setValue(cs().locator('input[aria-label="Seed"]'), 7);
  out.start = await press(cs().locator('button', { hasText: /^Start battle$/ })); await P.waitForTimeout(1500);
  out.startMsgs = await P.evaluate(() => [...document.querySelectorAll('section[aria-label="Battle start"] [role="alert"], section[aria-label="Battle start"] [role="status"]')].map(p => p.textContent));
  out.live = (await P.evaluate(() => document.querySelector('header small')?.textContent)) === 'LIVE BATTLE';
  if (out.live) { out.end = await endTurn(); out.state = await snap(); out.phase2 = await P.evaluate(() => document.querySelector('section[aria-label="Scenario, terrain and objectives"]')?.textContent?.replace(/\s+/g, ' ').slice(0, 110) ?? null); }
});
L.observe(`System ${JSON.stringify(out.system)}. Begin ${out.begin}; roster ${JSON.stringify(out.roster)}; misplaced ${JSON.stringify(out.misplaced)}. Start ${out.start} ${JSON.stringify(out.startMsgs)}; live ${out.live}; End turn ${out.end}; ${JSON.stringify(out.state)}; scenario "${out.phase2}".`);
if (!out.live) return { stop: 'no live battle', out };

const c1 = {};
r = await L.step('Export the runtime (X1); "Save portable battle"; End turn (changing the state); "Load portable battle"; Export again (X2) and compare X1 and X2', 'Load portable battle restores the exact saved state', async () => {
  c1.x1 = await exportRuntime('X1');
  c1.save = await portable('Save portable battle'); c1.saveMsgs = (await snap()).msgs;
  c1.end = await endTurn(); c1.changed = await snap();
  c1.load = await portable('Load portable battle'); c1.loaded = await snap();
  c1.x2 = await exportRuntime('X2');
});
c1.exact = !!(c1.x1?.json && c1.x2?.json) && canon(c1.x1.json) === canon(c1.x2.json);
if (!c1.exact && c1.x1?.json && c1.x2?.json) c1.diffKeys = Object.keys({ ...c1.x1.json, ...c1.x2.json }).filter(k => canon(c1.x1.json[k]) !== canon(c1.x2.json[k]));
L.observe(`X1 ${JSON.stringify(c1.x1?.files)} (${c1.x1?.json?.events?.length} events). Save portable ${c1.save} ${JSON.stringify(c1.saveMsgs)}. End turn ${c1.end} -> ${JSON.stringify(c1.changed?.log)}. Load portable ${c1.load} -> ${JSON.stringify(c1.loaded)}. X2 ${JSON.stringify(c1.x2?.files)} (${c1.x2?.json?.events?.length} events): ${c1.exact ? 'key-for-key identical to X1' : 'differs from X1 in ' + JSON.stringify(c1.diffKeys)}.`);

const c2 = {};
r = await L.step('"Save portable battle" (save A, the X2 state); End turn; "Save portable battle" (save B); "Recover previous portable save"; Export (X3) and compare with X2', 'Recover previous portable save restores the earlier save', async () => {
  c2.saveA = await portable('Save portable battle');
  c2.end = await endTurn(); c2.changed = await snap();
  c2.saveB = await portable('Save portable battle'); c2.saveBMsgs = (await snap()).msgs;
  c2.recover = await portable('Recover previous portable save'); c2.recovered = await snap();
  c2.x3 = await exportRuntime('X3');
});
c2.exact = !!(c1.x2?.json && c2.x3?.json) && canon(c1.x2.json) === canon(c2.x3.json);
if (!c2.exact && c1.x2?.json && c2.x3?.json) c2.diffKeys = Object.keys({ ...c1.x2.json, ...c2.x3.json }).filter(k => canon(c1.x2.json[k]) !== canon(c2.x3.json[k]));
L.observe(`Save A ${c2.saveA}. End turn ${c2.end} -> ${JSON.stringify(c2.changed?.log)}. Save B ${c2.saveB} ${JSON.stringify(c2.saveBMsgs)}. Recover previous portable save ${c2.recover} -> ${JSON.stringify(c2.recovered)}. X3 ${JSON.stringify(c2.x3?.files)} (${c2.x3?.json?.events?.length} events): ${c2.exact ? 'key-for-key identical to X2 (save A)' : 'differs from X2 in ' + JSON.stringify(c2.diffKeys)}.`);

const c3 = {};
r = await L.step('"Export portable battle", then "Export scenario template"; read both downloaded files', 'The portable export is a .nexus.phase2.json bundle with the runtime; the template is the bundle without the runtime', async () => {
  const before = new Set(downloads());
  c3.portable = await portable('Export portable battle'); await P.waitForTimeout(1500);
  const f1 = downloads().filter(x => !before.has(x));
  const mid = new Set(downloads());
  c3.template = await portable('Export scenario template'); await P.waitForTimeout(1500);
  const f2 = downloads().filter(x => !mid.has(x));
  const sum = (f) => { if (f.length !== 1) return { files: f }; const j = JSON.parse(fs.readFileSync(path.join(L.directory, f[0]), 'utf8')); return { file: f[0], schema: j.schema, version: j.version, keys: Object.keys(j), runtime: !!j.runtime, manifestFiles: j.manifest?.files ?? null, events: j.runtime?.events?.length ?? null }; };
  c3.f1 = sum(f1); c3.f2 = sum(f2);
});
L.observe(`Export portable battle ${c3.portable}: ${JSON.stringify(c3.f1)}. Export scenario template ${c3.template}: ${JSON.stringify(c3.f2)}.`);

out.c1 = { ...c1, x1: { files: c1.x1?.files, events: c1.x1?.json?.events?.length }, x2: { files: c1.x2?.files, events: c1.x2?.json?.events?.length } };
out.c2 = { ...c2, x3: { files: c2.x3?.files, events: c2.x3?.json?.events?.length } }; out.c3 = c3;
out.diagnostics = L.active.errors;
out.interactions = L.active.interactions.map(x => ({ n: x.number, error: x.error ?? null }));
return out;
