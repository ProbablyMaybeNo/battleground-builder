if (!L.active || L.active.id !== 'M16-09') return { aborted: 'M16-09 not active' };
const o = {};
const fill = async (loc, v) => { if ((await loc.count()) === 1 && await loc.isVisible()) { await setValue(loc, v); return true; } return false; };
const choose = async (loc, v) => { if ((await loc.count()) === 1 && await loc.isVisible()) { await loc.selectOption(v); await P.waitForTimeout(300); return true; } return false; };
const btn = (t) => cc().locator('button', { hasText: new RegExp('^' + t + '$') });
const ev = async () => { const s = await bstate(); return { latest: s.latest?.summary, details: s.latest?.details, msgs: await msgs(), unit: s.unitHint }; };
const mov = () => cc().evaluate(c => { const sel = c.querySelector('select[aria-label="Movement mode"]'); const box = sel?.closest('details'); return box ? { preview: box.querySelector('[aria-label="Movement preview"]')?.textContent ?? null, forcedLine: [...box.querySelectorAll('p')].map(p => p.textContent).find(t => /(Push|Pull|Retreat) destination|off-board|board|surface/i.test(t)) ?? null } : null; });
const where = async () => { await press(cc().locator('button', { hasText: /^Save$/ })); return P.evaluate(() => { const r = JSON.parse(localStorage.getItem('nexus.battle.runtime.v1') || 'null'); return r ? { units: r.setup.units.map(u => u.id.split(':')[0] + u.id.split(':')[2] + '@' + (u.position ? `${u.position.x},${u.position.y},${u.position.z}` : 'none')), lastCheck: (() => { const e = [...r.events].reverse().find(x => x.check); return e ? { seq: e.seq, summary: e.summary, success: e.check.result?.success, score: e.check.result?.audit?.score, target: e.check.result?.audit?.target } : null; })() } : null; }); };
const passInterrupts = async () => { const trail = []; for (let i = 0; i < 6; i++) { const t = await cc().evaluate(c => c.querySelector('section[aria-label="Pending interrupt"]')?.textContent?.replace(/\s+/g, ' ') ?? null); if (!t) break; let done = null; for (const re of ['^Scout #3 ', '^Scout #4 ', '^Scout #1 ']) { await selectActive(re); const b = cc().locator('section[aria-label="Pending interrupt"] button', { hasText: /^Pass$/ }); if ((await b.count()) === 1 && await b.isEnabled()) { done = re.trim() + ' Pass:' + await press(b); break; } } trail.push({ done, ev: (await ev()).details }); if (!done) break; } return trail; };
const setDest = async (x, y, z = 0) => { await openSummaryIn(cc(), 'Movement'); await fill(cc().locator('input[aria-label="Destination X"]'), x); await fill(cc().locator('input[aria-label="Destination Y"]'), y); await fill(cc().locator('input[aria-label="Destination Z"]'), z); };
const endTurn = async () => { const b = cc().locator('button', { hasText: /^End turn$/ }); const st = await press(b); const s = await bstate(); return st + ' -> ' + [s.header, ...(s.liveStatus || [])].join(' / '); };

let r = await L.step('End turn for Cyan and for Amber to reach round 2 (fresh AP)', 'Round 2, Cyan to act with full AP', async () => {
  o.end1 = await endTurn(); o.end2 = await endTurn(); await selectActive('^Scout #1 '); o.unit = (await bstate()).unitHint; o.where = await where();
});
L.observe(`End turn ${o.end1}; End turn ${o.end2}; Scout #1 "${o.unit}"; ${JSON.stringify(o.where)}.`);

o.forced = [];
r = await L.step('Scout #1 (12 / 4) with Amber Scout #4 (14 / 4) as Target: Forced movement Push, then Retreat — read each preview and Apply', 'Push and Retreat preview and apply', async () => {
  await openSummaryIn(cc(), 'Advanced and forced movement');
  for (const f of ['push', 'retreat']) {
    await selectActive('^Scout #1 '); await selectTarget('^Scout #4 ');
    await choose(cc().locator('select[aria-label="Forced movement"]'), f);
    const before = await mov(); const name = f[0].toUpperCase() + f.slice(1);
    const a = await press(btn('Apply ' + name)); const e = await ev(); const passes = await passInterrupts();
    o.forced.push({ f, preview: before.forcedLine, apply: a, ev: e.details, msgs: e.msgs, passes, where: (await where()).units });
  }
});
L.observe(o.forced.map(x => JSON.stringify(x)).join(' || '));

o.moves = [];
r = await L.step('Scout #1: Flight to 13 / 6 (Destination + Movement mode Flight, preview, Commit); then Climb 1.5 inches to 13 / 7.5 (preview, Commit); pass any Overwatch; read the positions and the recorded check after each', 'Flight and Climb preview and commit', async () => {
  for (const [mode, x, y] of [['flight', 13, 6], ['climb', 13, 7.5]]) {
    await selectActive('^Scout #1 '); await setDest(x, y);
    await openSummaryIn(cc(), 'Advanced and forced movement');
    await choose(cc().locator('select[aria-label="Movement mode"]'), mode);
    const before = await mov(); const name = mode[0].toUpperCase() + mode.slice(1);
    const c = await press(btn('Commit ' + name)); const e = await ev(); const passes = await passInterrupts();
    await selectActive('^Scout #1 ');
    o.moves.push({ mode, dest: [x, y], preview: before.preview, commit: c, ev: e.details, msgs: e.msgs, passes, unit: (await bstate()).unitHint, where: await where() });
  }
});
L.observe(o.moves.map(x => JSON.stringify(x)).join(' || '));
o.errors = L.active.errors.map(e => e.kind + ': ' + e.detail.slice(0, 160));
o.interactions = L.active.interactions.map(x => x.number + ':' + (x.error ? x.error.slice(0, 120) : 'ok'));
return o;
