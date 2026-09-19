if (!L.active || L.active.id !== 'M16-09') return { aborted: 'M16-09 not active' };
const o = { forced: [] };
const choose = async (loc, v) => { if ((await loc.count()) === 1 && await loc.isVisible()) { await loc.selectOption(v); await P.waitForTimeout(300); return true; } return false; };
const btn = (t) => cc().locator('button', { hasText: new RegExp('^' + t + '$') });
const ev = async () => { const s = await bstate(); return { details: s.latest?.details, msgs: await msgs(), unit: s.unitHint }; };
const mov = () => cc().evaluate(c => { const sel = c.querySelector('select[aria-label="Forced movement"]'); const box = sel?.closest('details'); return box ? [...box.querySelectorAll('p')].map(p => p.textContent).find(t => /(Push|Pull|Retreat) destination|board|surface|outside/i.test(t)) ?? null : null; });
const where = async () => { await press(cc().locator('button', { hasText: /^Save$/ })); return P.evaluate(() => { const r = JSON.parse(localStorage.getItem('nexus.battle.runtime.v1') || 'null'); return r ? r.setup.units.map(u => u.id.split(':')[0] + u.id.split(':')[2] + '@' + (u.position ? `${u.position.x},${u.position.y},${u.position.z}` : 'none')) : null; }); };
const r = await L.step('Scout #1 (13 / 6) with Amber Scout #4 (16 / 4, at the board edge) as Target: Pull, then Retreat — read each preview and Apply', 'Retreat previews and applies once the target is clear of the edge', async () => {
  await openSummaryIn(cc(), 'Advanced and forced movement');
  for (const f of ['pull', 'retreat']) {
    await selectActive('^Scout #1 '); await selectTarget('^Scout #4 ');
    await choose(cc().locator('select[aria-label="Forced movement"]'), f);
    const preview = await mov(); const name = f[0].toUpperCase() + f.slice(1);
    const a = await press(btn('Apply ' + name)); const e = await ev();
    o.forced.push({ f, preview, apply: a, ev: e.details, msgs: e.msgs, unit: e.unit, where: await where() });
  }
});
L.observe(o.forced.map(x => JSON.stringify(x)).join(' || '));
o.errors = L.active.errors.map(e => e.kind + ': ' + e.detail.slice(0, 160));
return o;
