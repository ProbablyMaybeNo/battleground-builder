// Shared B20 journey helpers (after lib.mjs + battle.mjs + h16.mjs). Options are matched by exact visible text in node;
// no pattern strings are passed into the page.
const AP = () => P.locator('section[aria-label="Automated players"]');
const SB = () => P.locator('section[aria-label="Simulation batches"]');
const REP = () => P.locator('dialog.authoring-dialog[open][aria-label="Battle replay"]');
const apStatus = () => P.evaluate(() => document.querySelector('section[aria-label="Automated players"] p[role="status"]')?.textContent ?? null);
const pickText = async (scope, l, text) => { const s = scope.locator(`select[aria-label="${l}"]`); if ((await s.count()) !== 1 || !(await s.isVisible()) || !(await s.isEnabled())) return 'unavailable'; const opts = await s.evaluate(e => [...e.options].map(o => ({ v: o.value, t: o.textContent }))); const o = opts.find(x => x.t === text); if (!o) return 'no option ' + text + ' in ' + JSON.stringify(opts.map(x => x.t)); await s.selectOption(o.v); await P.waitForTimeout(400); return 'chosen ' + text; };
const fillIn = async (scope, l, v) => { const f = scope.locator(`[aria-label="${l}"]`); if ((await f.count()) !== 1 || !(await f.isVisible()) || !(await f.isEnabled())) return 'unavailable'; await f.fill(String(v)); await P.keyboard.press('Tab'); await P.waitForTimeout(200); return 'set'; };
const loadAutoRef = async (name) => {
  await openRefs();
  const box = bp().locator('label', { hasText: /^Configure both teams for automation$/ }).locator('input[type="checkbox"]');
  if ((await box.count()) === 1 && await box.isVisible() && !(await box.isChecked())) { await L.click(box); await P.waitForTimeout(200); }
  const st = await press(bp().locator('button', { hasText: new RegExp('^Load ' + name + '$') })); await P.waitForTimeout(1500);
  const s = await bstate();
  return { load: st, brand: s.brand, header: s.header, live: s.liveStatus, mode: s.scores?.[1], scores: s.scores?.[0], active: s.active?.label, units: s.active?.options, msgs: await msgs(), sector: await P.evaluate(() => document.querySelector('header')?.textContent?.match(/SECTOR (.*?)Select/)?.[1] ?? null) };
};
// Opens each named summary in the Battle panel and returns its section text (trimmed).
const inspectSections = async (names, max = 700) => {
  const res = {};
  for (const n of names) {
    const loc = bp().locator('summary').filter({ hasText: n });
    let done = false;
    for (let i = 0; i < await loc.count() && !done; i++) { const s = loc.nth(i); const t = (await s.textContent()).trim(); if (t.startsWith(n) && await s.isVisible()) { if (!(await s.evaluate(e => e.parentElement.open))) { await L.click(s); await P.waitForTimeout(300); } res[t] = (await s.evaluate(e => e.parentElement.textContent)).replace(/\s+/g, ' ').trim().slice(0, max); done = true; } }
    if (!done) res[n] = 'not found';
  }
  return res;
};
const latestEvent = async () => { const s = await bstate(); return { summary: s.latest?.summary ?? null, details: s.latest?.details ?? null, unit: s.unitHint, msgs: s.messages }; };
const manualAttack = async (actor, target, kind = 'Ranged attack') => {
  const a = await pickText(cc(), 'Active unit', actor); const t = await pickText(cc(), 'Target', target);
  const before = await bstate();
  const btn = await press(cbtn(kind)); await actWait();
  return { actor: a, target: t, enabled: before.buttons?.[kind], hint: before.unitHint, press: btn, after: await latestEvent(), ap: await apStatus() };
};
const setAuto = async () => { await openSummaryIn(bp(), 'Automated players'); return [await fillIn(AP(), 'Automation step limit', 500), await fillIn(AP(), 'Automation round limit', 50), await pickText(AP(), 'Automation speed', 'Fast')]; };
const runAuto = async (maxMs) => { const trail = []; const r = await press(AP().locator('button', { hasText: /^Run automation$/ })); let s = null; for (let t = 0; t < maxMs; t += 1000) { await P.waitForTimeout(1000); s = await apStatus(); if (!trail.length || trail.at(-1) !== s) trail.push(s); if (/^(capped|stalled|finished|unsupported|waiting|failed|paused)/.test(s || '') && t > 1500) break; } return { run: r, trail: trail.slice(-4), final: s }; };
const battleSummary = async () => { const s = await bstate(); return { header: s.header, live: s.liveStatus, outcome: s.outcome, scores: s.scores?.[0], latest: s.latest?.summary, victory: await P.evaluate(() => (document.querySelector('section[aria-label="Scenario, terrain and objectives"]')?.textContent?.match(/Victory conditions reached\.[^.]*\./) ?? [null])[0]) }; };
const saveReloadLoad = async () => {
  const out = {};
  out.save = await press(cc().locator('button', { hasText: /^Save$/ })); out.saveMsgs = await msgs();
  out.stored = await P.evaluate(() => { const r = JSON.parse(localStorage.getItem('nexus.battle.runtime.v1') || 'null'); return r ? { board: r.setup?.board?.name, status: r.status, round: r.round, winner: r.winner, scores: r.scores, events: r.events?.length } : null; });
  await P.reload({ waitUntil: 'load' }); await P.waitForTimeout(2500);
  out.afterReload = (await bstate()).brand;
  await h.ensurePanel('Battle panel'); await P.waitForTimeout(800);
  const sum = bp().locator('details.battle-utilities > summary', { hasText: /^Demos and saved battles$/ });
  if ((await sum.count()) === 1 && await sum.isVisible() && !(await sum.evaluate(e => e.parentElement.open))) { await L.click(sum); await P.waitForTimeout(400); }
  out.load = await press(bp().locator('details.battle-utilities button', { hasText: /^Load saved battle$/ })); await P.waitForTimeout(1800);
  out.loaded = { brand: (await bstate()).brand, ...(await battleSummary()), msgs: await msgs() };
  out.loadedRuntime = await P.evaluate(() => { const r = JSON.parse(localStorage.getItem('nexus.battle.runtime.v1') || 'null'); return r ? { status: r.status, round: r.round, winner: r.winner, events: r.events?.length } : null; });
  return out;
};
const batchRuns = (name) => P.evaluate((nm) => new Promise((resolve) => { const req = indexedDB.open('nexus.simulation-runs.v1'); req.onsuccess = () => { const db = req.result; const tx = db.transaction(['batches', 'runs'], 'readonly'); const b = tx.objectStore('batches').getAll(); const r = tx.objectStore('runs').getAll(); tx.oncomplete = () => { const bt = b.result.map(x => x.value).find(x => x.name === nm); resolve(bt ? r.result.map(x => x.value).filter(x => x.batchId === bt.id).sort((a, c) => a.index - c.index).map(x => ({ seed: x.initial.seed, status: x.status, steps: x.checkpoint?.automation?.steps ?? 0, board: x.initial.setup?.board?.name, winner: x.checkpoint?.winner ?? null })) : null); db.close(); }; }; }), name);
const chooseBatch = async (name) => { const s = SB().locator('select[aria-label="Saved batch"]'); if ((await s.count()) !== 1 || !(await s.isVisible())) return 'unavailable'; const opts = await s.evaluate(e => [...e.options].map(o => ({ v: o.value, t: o.textContent }))); const o = opts.find(x => x.t.startsWith(name + ' ')) ?? opts.find(x => x.t === name); if (!o) return 'no option ' + name; await s.selectOption(o.v); await P.waitForTimeout(900); return 'chosen ' + o.t; };
const smallBatch = async (name, seeds) => {
  const out = {};
  await openSummaryIn(bp(), 'Simulation batches'); await openSummaryIn(SB(), 'Create a batch');
  out.fields = [await fillIn(SB(), 'Batch name', name), await fillIn(SB(), 'Batch seeds', seeds), await fillIn(SB(), 'Batch workers', 1), await fillIn(SB(), 'Batch delay', 0), await fillIn(SB(), 'Batch time limit', 120)];
  out.save = await press(SB().locator('button', { hasText: /^Save new batch$/ }));
  out.choose = await chooseBatch(name);
  out.start = await press(SB().locator('button', { hasText: /^Start \/ resume batch$/ }));
  const t0 = Date.now(); let runs = null;
  while (Date.now() - t0 < 240000) { await P.waitForTimeout(2000); runs = await batchRuns(name); if (Array.isArray(runs) && runs.length && runs.every(x => !['ready', 'running'].includes(x.status))) break; }
  await P.waitForTimeout(1500);
  out.ms = Date.now() - t0; out.runs = runs;
  out.msg = await P.evaluate(() => document.querySelector('section[aria-label="Simulation batches"] > p[role="status"]')?.textContent?.trim() ?? null);
  out.summary = await P.evaluate(() => [...(document.querySelector('section[aria-label="Simulation batches"]')?.querySelectorAll(':scope > p') ?? [])].map(p => p.textContent).find(t => /runs · /.test(t)) ?? null);
  return out;
};
const replayOne = async (seed) => {
  const out = {};
  const li = SB().locator('li.automation-decision').filter({ hasText: new RegExp('^Seed ' + seed + ' · ') });
  const sum = li.locator('details > summary');
  if ((await sum.count()) === 1 && await sum.isVisible() && !(await sum.evaluate(e => e.parentElement.open))) { await L.click(sum); await P.waitForTimeout(300); }
  out.row = (await sum.count()) === 1 ? await sum.textContent() : 'row count ' + (await sum.count());
  out.open = await press(li.locator('button', { hasText: /^Replay recorded battle$/ }));
  const rs = () => P.evaluate(() => { const d = document.querySelector('dialog[open][aria-label="Battle replay"]'); if (!d) return null; return { action: [...d.querySelectorAll('label')].find(l => l.querySelector('input[aria-label="Replay action"]'))?.textContent.trim() ?? null, status: d.querySelector('p[role="status"]')?.textContent ?? null, alert: d.querySelector('[role="alert"]')?.textContent ?? null, h3: d.querySelector('.simulation-review > h3')?.textContent ?? null, reason: d.querySelector('.simulation-review > h3')?.nextElementSibling?.textContent ?? null, board: !!d.querySelector('section[aria-label="Recorded board"] canvas') }; });
  for (let i = 0; i < 40; i++) { await P.waitForTimeout(250); const s = await rs(); if (s && (s.action || s.alert)) break; }
  out.initial = await rs();
  out.next = await press(REP().locator('button', { hasText: /^Next action$/ })); out.afterNext = await rs();
  out.close = await press(REP().locator('button[aria-label="Close Battle replay"]')); await P.waitForTimeout(500);
  out.closed = !(await rs());
  return out;
};
