// M17-04 - Switching between battles (Phase 3 repair #4 retest: "selected an enemy in a reference, then loaded the
// custom portable save ... without a stale target or blank screen"). Null-safe reads only.
if (L.active) return { aborted: 'mission active: ' + L.active.id };
const coords = await import('file:///C:/Users/Admin/AppData/Local/Temp/claude/D--AI-Workstation-Battleground-builder/02f92495-899e-49be-a155-e4fc77b77c8d/scratchpad/coords2.mjs?v=1402');
const cal = ctx.vars.cal14; const scr = (x, y) => coords.screenFor(cal, x, y);
const out = {};
const clickAt = async (x, y) => { const s = scr(x, y); await P.mouse.move(s.sx, s.sy, { steps: 12 }); await P.waitForTimeout(300); await P.mouse.down(); await P.waitForTimeout(60); await P.mouse.up(); await P.waitForTimeout(800); };
const eventLog = () => P.evaluate(() => { const c = document.querySelector('aside[id^="workspace-panel-"] section[aria-label="Combat controls"]'); const d = c ? [...c.querySelectorAll('details')].find(x => /^Full event log/.test(x.querySelector('summary')?.textContent ?? '')) : null; return d ? { summary: d.querySelector('summary').textContent, articles: [...d.querySelectorAll('.battle-event-log article')].map(a => a.textContent.replace(/\s+/g, ' ').trim()) } : null; });
const view = () => P.evaluate(() => { const c = document.querySelector('aside[id^="workspace-panel-"] section[aria-label="Combat controls"]'); const sel = (l) => { const e = c?.querySelector(`select[aria-label="${l}"]`); return e ? { value: e.value, label: e.selectedOptions[0]?.textContent ?? null, options: [...e.options].map(o => o.textContent) } : null; }; const legal = c ? [...c.querySelectorAll('.section-label')].find(s => s.textContent === 'LEGAL ACTIONS')?.parentElement : null; return { brand: document.querySelector('header small')?.textContent ?? null, sector: document.querySelector('header')?.textContent?.match(/SECTOR (.*?)Select/)?.[1] ?? null, active: sel('Active unit'), target: sel('Target'), authored: sel('Authored action'), authoredTarget: sel('Authored action target'), legalHints: legal ? [...legal.querySelectorAll('p.hint')].map(p => p.textContent).slice(1, 3) : null, areaPreview: c?.querySelector('[aria-label="Area preview"]')?.textContent?.replace(/\s+/g, ' ').slice(0, 120) ?? null, msgs: c ? [...c.querySelectorAll(':scope > p[role="alert"], :scope > p[role="status"]')].map(p => p.textContent.trim()) : null }; });
const canvasStats = () => P.evaluate(() => { const gl = document.querySelector('canvas'); if (!gl) return null; const c = document.createElement('canvas'); c.width = 200; c.height = 120; const g = c.getContext('2d'); g.drawImage(gl, 0, 0, 200, 120); const d = g.getImageData(0, 0, 200, 120).data; const colors = new Set(); let lum = 0; for (let i = 0; i < d.length; i += 4) { colors.add((d[i] >> 4) + ',' + (d[i + 1] >> 4) + ',' + (d[i + 2] >> 4)); lum += d[i] + d[i + 1] + d[i + 2]; } return { distinctColours: colors.size, meanLum: Math.round(lum / (d.length / 4) / 3) }; });
const portable = async (label) => { await openSummaryIn(cc(), 'Battle files and examples'); await openSummaryIn(cc(), 'Portable saves and recovery'); const st = await press(cc().locator('button', { hasText: new RegExp('^' + label + '$') })); await P.waitForTimeout(1500); return st; };
const pre = await P.evaluate(() => document.querySelector('header small')?.textContent);
if (pre !== 'BOARD EDITOR') return { aborted: 'precondition', pre };

L.startMission('M17-04');

let r = await L.step('Recorded setup: Battle panel, Team Bravo + QA Squad Team, "QA Switch Battle", Begin setup; deploy QA Squad Team at 10,22 / 12,22 / 14,22 / 16,22 and Team Bravo at 10,25 / 12,25 / 14,25 / 16,25; Whole team, Seed 7, Start battle; QA Ranger #5 moves to 10.5 / 20.25 and QA Ranger #6 to 12.5 / 20.25; End turn; "Save portable battle"', 'A saved custom battle with a move log exists', async () => {
  await h.ensurePanel('Battle panel'); await P.waitForTimeout(700);
  const teamBtn = (n) => bp().locator('.entity-list button').filter({ hasText: new RegExp('^' + n + '\\d+ units') });
  for (const [n, want] of [['Faction team', false], ['Team Alpha', false], ['Team Bravo', true], ['QA Squad Team', true], ['QA Squad Team Copy', false]]) { const b = teamBtn(n); if ((await b.count()) === 1 && ((await b.getAttribute('aria-pressed')) === 'true') !== want) { await L.click(b); await P.waitForTimeout(250); } }
  await setValue(bp().locator('textarea[aria-label="Battle name"]'), 'QA Switch Battle');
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
  await cs().locator('select[aria-label="Turn structure"]').selectOption('team');
  await setValue(cs().locator('input[aria-label="Seed"]'), 7);
  out.start = await press(cs().locator('button', { hasText: /^Start battle$/ })); await P.waitForTimeout(1500);
  out.startMsgs = await P.evaluate(() => [...document.querySelectorAll('section[aria-label="Battle start"] [role="alert"], section[aria-label="Battle start"] [role="status"]')].map(p => p.textContent));
  if ((await P.evaluate(() => document.querySelector('header small')?.textContent)) !== 'LIVE BATTLE') return;
  out.m5 = (await (async () => { await selectActive('^QA Ranger #5 '); return moveTo(10.5, 20.25); })());
  out.m6 = (await (async () => { await selectActive('^QA Ranger #6 '); return moveTo(12.5, 20.25); })());
  out.end = await press(cc().locator('button', { hasText: /^End turn$/ }));
  out.save = await portable('Save portable battle');
  out.log = await eventLog(); out.view = await view();
});
L.observe(`Roster ${JSON.stringify(out.roster)}; misplaced ${JSON.stringify(out.misplaced)}. Start ${out.start} ${JSON.stringify(out.startMsgs)}. Moves: #5 ${JSON.stringify(out.m5?.details)}, #6 ${JSON.stringify(out.m6?.details)}. End turn ${out.end}. Save portable ${out.save}. Log ${JSON.stringify(out.log)}. View ${JSON.stringify({ sector: out.view?.sector, msgs: out.view?.msgs })}.`);
if (!out.log || out.save !== 'pressed') return { stop: 'custom battle not saved', out };

const c0 = {};
r = await L.step('Load the Summed roll-over reference battle; select Scout #1 (Cyan) as Active unit and Amber Scout #3 as Target; choose Authored action Suppressive fire aimed at Amber Scout #3 (cover and area inspection shown)', 'A reference battle with an enemy target and cover inspection selected', async () => {
  c0.load = await loadRef('Summed roll-over');
  await selectActive('^Scout #1 '); await selectTarget('^Scout #3 ');
  const a = cc().locator('select[aria-label="Authored action"]'); if ((await a.count()) === 1 && await a.isVisible()) { await a.selectOption('suppressive-fire'); await P.waitForTimeout(250); }
  const t = cc().locator('select[aria-label="Authored action target"]'); if ((await t.count()) === 1 && await t.isVisible()) { await t.selectOption('unit:amber:unit:1:amber-scout'); await P.waitForTimeout(350); }
  c0.view = await view(); c0.canvas = await canvasStats();
});
L.observe(`Load ${JSON.stringify(c0.load)}. Reference view ${JSON.stringify(c0.view)}; canvas ${JSON.stringify(c0.canvas)}.`);

const c1 = {};
r = await L.step('With that enemy target selected, open "Battle files and examples" > "Portable saves and recovery" and press "Load portable battle" (the custom QA Switch Battle); read the board, units, target and authored selections, the canvas and the full event log', 'The custom board and units show with no blank screen; target and cover inspection are reset; the move log is intact', async () => {
  c1.load = await portable('Load portable battle'); await P.waitForTimeout(800);
  c1.view = await view(); c1.canvas = await canvasStats(); c1.log = await eventLog();
});
c1.logIntact = JSON.stringify(c1.log) === JSON.stringify(out.log);
L.observe(`Load portable ${c1.load}. View ${JSON.stringify(c1.view)}; canvas ${JSON.stringify(c1.canvas)}. Log ${JSON.stringify(c1.log)}; identical to the saved custom log: ${c1.logIntact}. Console diagnostics so far: ${JSON.stringify(L.active.errors.map(e => e.kind + ': ' + e.detail.slice(0, 100)))}.`);

out.c0 = c0; out.c1 = c1;
out.diagnostics = L.active.errors;
out.interactions = L.active.interactions.map(x => ({ n: x.number, error: x.error ?? null }));
return out;
