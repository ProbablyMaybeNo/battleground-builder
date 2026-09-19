// M15-10 - Event logs, pause, save and export. Recorded setup: fresh whole-team "QA Log Battle" (QA Squad
// Team at y 22.5, Team Bravo at y 25.5), no armor stat, Damage 1, Summed roll-over, no Objective, seed 7.
// Source: BattleEventLog ("Full event log / N", search, "X of N events", "No events match your search."),
// CombatPanel Pause/Resume (combat.pause/resume; actions need status playing -> "Battle is not playing."),
// combat.save (KEY nexus.battle.runtime.v1, previous save kept in KEY.previous), loadSaved, recoverSaved
// ("Recover previous quick save"), Export (JSON.stringify(active) as nexus-battle.json).
if (L.active) return { aborted: 'mission active: ' + L.active.id };
const coords = await import('file:///C:/Users/Admin/AppData/Local/Temp/claude/D--AI-Workstation-Battleground-builder/02f92495-899e-49be-a155-e4fc77b77c8d/scratchpad/coords2.mjs?v=1402');
const fs = await import('node:fs'); const path = await import('node:path');
const cal = ctx.vars.cal14; if (!cal) return { aborted: 'no calibration' };
const cam = await P.evaluate(() => (document.querySelector('[aria-label="Board readouts"]')?.textContent ?? '').match(/CAMERA\s*(\w+)/)?.[1] ?? null);
if (cam !== 'TOP') return { aborted: 'camera is ' + cam };
const scr = (x, y) => coords.screenFor(cal, x, y);
const out = {};
const clickAt = async (x, y) => { const s = scr(x, y); await P.mouse.move(s.sx, s.sy, { steps: 12 }); await P.waitForTimeout(300); await P.mouse.down(); await P.waitForTimeout(60); await P.mouse.up(); await P.waitForTimeout(800); };
const msgs = () => P.evaluate(() => { const c = document.querySelector('aside[id^="workspace-panel-"] section[aria-label="Combat controls"]'); return c ? [...c.querySelectorAll(':scope > p[role="alert"], :scope > p[role="status"]')].map(p => (p.getAttribute('role') === 'alert' ? 'ALERT: ' : 'STATUS: ') + p.textContent.trim()) : null; });
const downloads = () => fs.readdirSync(L.directory).filter(f => /\.json$/.test(f) && !/report\.json$/.test(f));
const canon = (v) => JSON.stringify(v, (k, x) => x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.keys(x).sort().map(key => [key, x[key]])) : x);
const logSummary = () => cc().locator('summary', { hasText: /^Full event log \/ \d+$/ });
const logState = () => cc().evaluate(c => { const d = [...c.querySelectorAll('details')].find(x => /^Full event log/.test(x.querySelector('summary')?.textContent ?? '')); if (!d) return null; return { summary: d.querySelector('summary').textContent, open: d.open, count: d.querySelector('p[role="status"]')?.textContent ?? null, articles: d.querySelectorAll('.battle-event-log article').length, empty: [...d.querySelectorAll('.battle-event-log > p')].map(p => p.textContent), first: d.querySelector('.battle-event-log article p')?.textContent ?? null }; });
const fingerprint = async () => { const s = await bstate(); return { header: s.header, live: s.liveStatus, latest: s.latest?.summary, log: (await logState())?.summary, scores: s.scores?.[0] }; };
const pre = await bstate();
if (!['LIVE BATTLE', 'BATTLE SETUP', 'BOARD EDITOR'].includes(pre.brand)) return { aborted: 'precondition', pre: pre.brand };

L.startMission('M15-10');

let r = await L.step('Recorded setup: Back to board editor; begin a fresh "QA Log Battle" (Team Bravo + QA Squad Team); deploy QA Squad Team at 10,22 / 12,22 / 14,22 / 16,22 and Team Bravo at 10,25 / 12,25 / 14,25 / 16,25; Rules & play: Whole team, Armor stat none, Damage 1; Summed roll-over, no Objective; Seed 7; Start battle. Then QA Ranger #5 Ranged attacks Bravo Leader #1 twice, QA Ranger #6 Ranged attacks Bravo Trooper #2, and End turn', 'A live battle with several events, including attacks with dice, range and cover details', async () => {
  const back = P.locator('button', { hasText: /^Back to board editor$/ });
  for (let i = 0; i < await back.count(); i++) if (await back.nth(i).isVisible()) { await L.click(back.nth(i)); await P.waitForTimeout(900); break; }
  await h.ensurePanel('Battle panel'); await P.waitForTimeout(800);
  const teamBtn = (n) => bp().locator('.entity-list button').filter({ hasText: new RegExp('^' + n + '\\d+ units') });
  for (const [n, want] of [['Faction team', false], ['Team Alpha', false], ['Team Bravo', true], ['QA Squad Team', true], ['QA Squad Team Copy', false]]) { const b = teamBtn(n); if (((await b.getAttribute('aria-pressed')) === 'true') !== want) { await L.click(b); await P.waitForTimeout(250); } }
  await setValue(bp().locator('textarea[aria-label="Battle name"]'), 'QA Log Battle');
  await L.click(bp().locator('button', { hasText: /^Begin setup$/ })); await P.waitForTimeout(1200);
  const roster = await bp().evaluate(a => [...a.querySelectorAll('.deployment-roster button')].map(b => b.querySelector('span:not(.color-dot)')?.childNodes[0]?.textContent));
  const qaCells = [[10, 22], [12, 22], [14, 22], [16, 22]], bravoCells = [[10, 25], [12, 25], [14, 25], [16, 25]];
  const qa = roster.map((t, i) => [t, i]).filter(([t]) => t === 'QA Squad Team').map(([, i]) => i), bravo = roster.map((t, i) => [t, i]).filter(([t]) => t === 'Team Bravo').map(([, i]) => i);
  const want = new Map([...qa.map((i, k) => [i, qaCells[k]]), ...bravo.map((i, k) => [i, bravoCells[k]])]);
  for (const [i, [x, y]] of want) { await L.click(bp().locator('.deployment-roster button').nth(i)); await P.waitForTimeout(250); await L.click(bp().locator('section[aria-label="Selected unit"] button', { hasText: /Arm placement/ })); await P.waitForTimeout(250); await clickAt(x, y); }
  out.roster = await bp().evaluate(a => [...a.querySelectorAll('.deployment-roster button')].map(b => b.textContent.trim().replace(/\s+/g, ' ')));
  out.misplaced = out.roster.map((t, i) => { const w = want.get(i); const m = /Placed · ([\d.]+), ([\d.]+)/.exec(t); return w && !(m && Number(m[1]) === w[0] + 0.5 && Number(m[2]) === w[1] + 0.5) ? t : null; }).filter(Boolean);
  if (out.misplaced.length) return;
  await L.click(bp().locator('nav[aria-label="Battle setup views"] button', { hasText: /Rules & play/ })); await P.waitForTimeout(500);
  await cs().locator('select[aria-label="Turn structure"]').selectOption('team'); await P.waitForTimeout(200);
  const armor = cs().locator('select[aria-label="Armor stat"]');
  if ((await armor.evaluate(e => [...e.options].some(o => o.value === ''))) && (await armor.inputValue()) !== '') { await armor.selectOption(''); await P.waitForTimeout(150); }
  await setValue(cs().locator('input[aria-label="Damage"]'), 1);
  const chk = cs().locator('summary', { hasText: /^Checks and objective$/ });
  if ((await chk.count()) === 1 && !(await chk.evaluate(e => e.parentElement.open))) { await L.click(chk); await P.waitForTimeout(300); }
  const mech = cs().locator('select[aria-label="Attack mechanic"]');
  const summed = await mech.evaluate(e => [...e.options].find(o => /^Summed roll-over/.test(o.textContent))?.value ?? null);
  if (summed !== null) { await mech.selectOption(summed); await P.waitForTimeout(150); }
  const obj = cs().locator('select[aria-label="Objective"]'); if ((await obj.inputValue()) !== '') { await obj.selectOption(''); await P.waitForTimeout(150); }
  await setValue(cs().locator('input[aria-label="Seed"]'), 7);
  out.rules = await cs().evaluate(s => Object.fromEntries(['Armor stat', 'Damage', 'Attack mechanic', 'Objective', 'Round limit'].map(l => { const e = s.querySelector(`[aria-label="${l}"]`); return [l, e?.tagName === 'SELECT' ? e.selectedOptions[0]?.textContent : e?.value]; })));
  await L.click(cs().locator('button', { hasText: /^Start battle$/ })); await P.waitForTimeout(1800);
  const s = await bstate(); out.start = [s.brand, s.header, ...(s.liveStatus || [])].join(' / ');
  if (s.brand !== 'LIVE BATTLE') return;
  if (/Bravo/.test(s.liveStatus?.[0] || '')) { await L.click(cc().locator('button', { hasText: /^End turn$/ })); await actWait(); out.bravoFirst = true; }
  const rolls = cc().locator('input[aria-label="Rolls"]'); if (await rolls.count() && (await rolls.inputValue()) !== '') { const sm = cc().locator('summary', { hasText: /^Manual dice entry$/ }); if (!(await sm.evaluate(e => e.parentElement.open))) { await L.click(sm); await P.waitForTimeout(200); } await setValue(rolls, ''); }
  out.events = [];
  for (const [a, t] of [['^QA Ranger #5 ', '^Bravo Leader #1 '], ['^QA Ranger #5 ', '^Bravo Leader #1 '], ['^QA Ranger #6 ', '^Bravo Trooper #2 ']]) { await selectActive(a); await selectTarget(t); if (await cbtn('Ranged attack').isEnabled()) { await L.click(cbtn('Ranged attack')); await actWait(); await P.waitForTimeout(300); } out.events.push((await bstate()).latest?.summary); }
  await L.click(cc().locator('button', { hasText: /^End turn$/ })); await actWait();
  out.after = await fingerprint();
});
if (out.misplaced?.length || !/LIVE BATTLE/.test(out.start || '')) return { stop: 'setup incomplete; mission left IN PROGRESS', out };
L.observe(`Roster ${JSON.stringify(out.roster)}. Rules ${JSON.stringify(out.rules)}. Start "${out.start}"${out.bravoFirst ? ' (Bravo first, ended)' : ''}. Events: ${JSON.stringify(out.events)}; after End turn ${JSON.stringify(out.after)}.`);

// ---- check 1: latest event and full log search -----------------------------------------------
const c1 = {};
r = await L.step('Team Bravo: Bravo Trooper #2 Ranged attacks QA Ranger #6; read Latest event. Open "Full event log"; search "Seeded dice", then "zzqq", then clear the search', 'Latest event lists dice, range and cover; the search filters with "X of N events" and shows "No events match your search."', async () => {
  await selectActive('^Bravo Trooper #2 '); await selectTarget('^QA Ranger #6 ');
  if (await cbtn('Ranged attack').isEnabled()) { await L.click(cbtn('Ranged attack')); await actWait(); await P.waitForTimeout(300); }
  const s = await bstate(); c1.latest = { summary: s.latest?.summary, details: s.latest?.details };
  if (!(await logSummary().evaluate(e => e.parentElement.open))) { await L.click(logSummary()); await P.waitForTimeout(300); }
  const search = cc().locator('input[type="search"]');
  c1.initial = await logState();
  await search.fill('Seeded dice'); await P.waitForTimeout(300); c1.dice = await logState();
  await search.fill('zzqq'); await P.waitForTimeout(300); c1.none = await logState();
  await search.fill(''); await P.waitForTimeout(300); c1.cleared = await logState();
});
L.observe(`Latest ${JSON.stringify(c1.latest)}. Log initial ${JSON.stringify(c1.initial)}; "Seeded dice" ${JSON.stringify(c1.dice)}; "zzqq" ${JSON.stringify(c1.none)}; cleared ${JSON.stringify(c1.cleared)}.`);

// ---- check 2: pause and resume ---------------------------------------------------------------
const c2 = {};
r = await L.step('Press Pause; read the status and controls; select Bravo Trooper #3 and press "Rest / recover" (Resource operations and recovery); then press Resume', 'Pause and Resume toggle the status, and actions are refused while paused', async () => {
  c2.before = await fingerprint();
  await L.click(cc().locator('button', { hasText: /^Pause$/ })); await P.waitForTimeout(500);
  const s = await bstate(); c2.paused = { live: s.liveStatus, badge: s.badge, ranged: s.buttons?.['Ranged attack'], move: s.buttons?.['Preview move'], end: s.buttons?.['End turn'], resume: s.buttons?.['Resume'], save: s.buttons?.['Save'] };
  await selectActive('^Bravo Trooper #3 ');
  const sum = cc().locator('summary', { hasText: /^Resource operations and recovery$/ });
  if ((await sum.count()) === 1 && !(await sum.evaluate(e => e.parentElement.open))) { await L.click(sum); await P.waitForTimeout(300); }
  const rest = cc().locator('button', { hasText: /^Rest \/ recover$/ });
  c2.restState = (await rest.count()) === 1 && await rest.isVisible() ? ((await rest.isEnabled()) ? 'enabled' : 'disabled') : 'not visible';
  if (c2.restState === 'enabled') { await L.click(rest); await actWait(); await P.waitForTimeout(300); }
  c2.refusal = await msgs(); c2.whilePaused = await fingerprint();
  await L.click(cc().locator('button', { hasText: /^Resume$/ })); await P.waitForTimeout(500);
  const s2 = await bstate(); c2.resumed = { live: s2.liveStatus, ranged: s2.buttons?.['Ranged attack'], end: s2.buttons?.['End turn'], pause: s2.buttons?.['Pause'] };
});
L.observe(`Before ${JSON.stringify(c2.before)}. Paused ${JSON.stringify(c2.paused)}. Rest / recover ${c2.restState}; messages ${JSON.stringify(c2.refusal)}; state while paused ${JSON.stringify(c2.whilePaused)}. Resumed ${JSON.stringify(c2.resumed)}.`);

// ---- check 3: save, reload, load, recover previous, export -------------------------------------
const c3 = {};
r = await L.step('Press Save (save A); Bravo Trooper #3 Ranged attacks QA Ranger #7; press Save again (save B)', 'Each save is stored, and save A becomes the previous quick save', async () => {
  await L.click(cc().locator('button', { hasText: /^Save$/ })); await P.waitForTimeout(500);
  c3.A = await P.evaluate(() => localStorage.getItem('nexus.battle.runtime.v1'));
  c3.fpA = await fingerprint(); c3.msgA = await msgs();
  await selectActive('^Bravo Trooper #3 '); await selectTarget('^QA Ranger #7 ');
  if (await cbtn('Ranged attack').isEnabled()) { await L.click(cbtn('Ranged attack')); await actWait(); await P.waitForTimeout(300); }
  await L.click(cc().locator('button', { hasText: /^Save$/ })); await P.waitForTimeout(500);
  c3.B = await P.evaluate(() => localStorage.getItem('nexus.battle.runtime.v1'));
  c3.prevIsA = (await P.evaluate(() => localStorage.getItem('nexus.battle.runtime.v1.previous'))) === c3.A;
  c3.fpB = await fingerprint();
});
const evA = JSON.parse(c3.A).events.length, evB = JSON.parse(c3.B).events.length;
L.observe(`Save A: ${JSON.stringify(c3.fpA)} (${evA} events; ${JSON.stringify(c3.msgA)}). Save B: ${JSON.stringify(c3.fpB)} (${evB} events). Previous quick save equals save A: ${c3.prevIsA}.`);

const before = new Set(downloads());
r = await L.step('Reload the page; in the Battle panel open "Demos and saved battles" and press "Load saved battle"; then press Export', 'The restored battle is exactly save B, and Export downloads nexus-battle.json', async () => {
  await P.reload({ waitUntil: 'load' }); await P.waitForTimeout(2500);
  c3.afterReload = (await bstate()).brand;
  await h.ensurePanel('Battle panel'); await P.waitForTimeout(800);
  const sum = bp().locator('details.battle-utilities > summary', { hasText: /^Demos and saved battles$/ });
  if ((await sum.count()) === 1 && !(await sum.evaluate(e => e.parentElement.open))) { await L.click(sum); await P.waitForTimeout(400); }
  const load = bp().locator('details.battle-utilities button', { hasText: /^Load saved battle$/ });
  if ((await load.count()) === 1 && await load.isVisible()) { await L.click(load); await P.waitForTimeout(1800); c3.loaded = true; }
  c3.fpLoaded = await fingerprint(); c3.msgLoaded = await msgs();
  const exp = cc().locator('button', { hasText: /^Export$/ });
  if ((await exp.count()) === 1 && await exp.isEnabled()) { await L.click(exp); await P.waitForTimeout(2500); }
  c3.files = downloads().filter(f => !before.has(f));
});
c3.exportFile = c3.files?.find(f => /nexus-battle\.json$/.test(f)) ?? null;
c3.exported = c3.exportFile ? JSON.parse(fs.readFileSync(path.join(L.directory, c3.exportFile), 'utf8')) : null;
c3.exactB = !!c3.exported && canon(c3.exported) === canon(JSON.parse(c3.B));
if (c3.exported && !c3.exactB) { const b = JSON.parse(c3.B); c3.diffKeys = Object.keys({ ...b, ...c3.exported }).filter(k => canon(b[k]) !== canon(c3.exported[k])); }
L.observe(`After reload "${c3.afterReload}"; loaded ${!!c3.loaded}; ${JSON.stringify(c3.fpLoaded)}; messages ${JSON.stringify(c3.msgLoaded)}. Export produced ${JSON.stringify(c3.files)}; the exported runtime ${c3.exactB ? 'is key-for-key identical to' : 'differs from'} save B${c3.diffKeys ? ' in ' + JSON.stringify(c3.diffKeys) : ''} (${c3.exported?.events?.length} events).`);

r = await L.step('Open "Battle files and examples" and press "Recover previous quick save"', 'The previous quick save (save A) is restored', async () => {
  const sum = cc().locator('summary', { hasText: /^Battle files and examples$/ });
  if ((await sum.count()) === 1 && !(await sum.evaluate(e => e.parentElement.open))) { await L.click(sum); await P.waitForTimeout(300); }
  const rec = cc().locator('button', { hasText: /^Recover previous quick save$/ });
  c3.recState = (await rec.count()) === 1 && await rec.isVisible() ? ((await rec.isEnabled()) ? 'enabled' : 'disabled') : 'not visible';
  if (c3.recState === 'enabled') { await L.click(rec); await P.waitForTimeout(1500); }
  c3.fpRecovered = await fingerprint(); c3.msgRecovered = await msgs();
});
L.observe(`Recover previous quick save ${c3.recState}; ${JSON.stringify(c3.fpRecovered)}; messages ${JSON.stringify(c3.msgRecovered)}. Save A was ${JSON.stringify(c3.fpA)}.`);

out.c1 = c1; out.c2 = c2; out.c3 = { ...c3, A: undefined, B: undefined, exported: undefined, evA, evB };
out.diagnostics = L.active.errors;
out.interactions = L.active.interactions.map(x => ({ n: x.number, error: x.error ?? null }));
return out;
