// M16-09 continuation (after h16.mjs). Climb: horizontal distance <= 2 x base diameter (advancedMovement.ts:23);
// Disengage needs an enemy in contact at the start; Overwatch (movement-path) interrupts movements.
if (!L.active || L.active.id !== 'M16-09') return { aborted: 'M16-09 not active' };
const o = {};
const fill = async (loc, v) => { if ((await loc.count()) === 1 && await loc.isVisible()) { await setValue(loc, v); return true; } return false; };
const choose = async (loc, v) => { if ((await loc.count()) === 1 && await loc.isVisible()) { await loc.selectOption(v); await P.waitForTimeout(300); return true; } return false; };
const btn = (t) => cc().locator('button', { hasText: new RegExp('^' + t + '$') });
const ev = async () => { const s = await bstate(); return { latest: s.latest?.summary, details: s.latest?.details, msgs: await msgs(), unit: s.unitHint }; };
const mov = () => cc().evaluate(c => { const sel = c.querySelector('select[aria-label="Movement mode"]'); const box = sel?.closest('details'); return box ? { preview: box.querySelector('[aria-label="Movement preview"]')?.textContent ?? null, forcedLine: [...box.querySelectorAll('p')].map(p => p.textContent).find(t => /destination|elimination|board|surface|range|Choose|must|within|contact/i.test(t)) ?? null, buttons: [...box.querySelectorAll('button')].map(b => b.textContent.trim() + ':' + (b.disabled ? 'disabled' : 'enabled')) } : null; });
const seqLine = () => cc().evaluate(c => { const sel = c.querySelector('select[aria-label="Sequence"]'); const box = sel?.closest('details'); return box ? [...box.querySelectorAll('p.hint')].map(p => p.textContent).find(t => /^Morale:/.test(t)) ?? null : null; });
const equipLines = () => cc().evaluate(c => { const sel = c.querySelector('select[aria-label="Equipment instance"]'); const box = sel?.closest('details'); return box ? [...box.querySelectorAll('.property-line, .hazard-note')].map(p => p.textContent) : null; });
const pos = () => P.evaluate(async () => null);
const where = async () => { await press(cc().locator('button', { hasText: /^Save$/ })); return P.evaluate(() => { const r = JSON.parse(localStorage.getItem('nexus.battle.runtime.v1') || 'null'); return r ? r.setup.units.map(u => u.id.split(':')[0] + u.id.split(':')[2] + '@' + (u.position ? `${u.position.x},${u.position.y},${u.position.z}` : 'none')) : null; }); };
const passInterrupts = async () => { const trail = []; for (let i = 0; i < 6; i++) { const t = await cc().evaluate(c => c.querySelector('section[aria-label="Pending interrupt"]')?.textContent?.replace(/\s+/g, ' ') ?? null); if (!t) break; let done = null; for (const re of ['^Scout #3 ', '^Scout #4 ', '^Scout #1 ']) { await selectActive(re); const b = cc().locator('section[aria-label="Pending interrupt"] button', { hasText: /^Pass$/ }); if ((await b.count()) === 1 && await b.isEnabled()) { done = re.trim() + ' Pass:' + await press(b); break; } } trail.push({ interrupt: t, done, ev: (await ev()).details }); if (!done) break; } return trail; };
const setDest = async (x, y, z = 0) => { await openSummaryIn(cc(), 'Movement'); await fill(cc().locator('input[aria-label="Destination X"]'), x); await fill(cc().locator('input[aria-label="Destination Y"]'), y); await fill(cc().locator('input[aria-label="Destination Z"]'), z); };
const advanced = async (mode, x, y) => { await selectActive('^Scout #1 '); await setDest(x, y); await openSummaryIn(cc(), 'Advanced and forced movement'); await choose(cc().locator('select[aria-label="Movement mode"]'), mode); const before = await mov(); const name = mode[0].toUpperCase() + mode.slice(1); const c = await press(btn('Commit ' + name)); const e1 = await ev(); const passes = await passInterrupts(); await selectActive('^Scout #1 '); return { mode, dest: [x, y], preview: before.preview, commit: c, ev: e1.details, passes, after: await ev() }; };

let r = await L.step('Resolve the Overwatch interrupt left pending by the Jump: select each Amber responder and press Pass until nothing is pending; read where Scout #1 ended', 'The paused Jump completes once the interrupt is passed', async () => {
  o.pass = await passInterrupts(); await selectActive('^Scout #1 '); o.after = await ev(); o.where = await where();
});
L.observe(`Passes ${JSON.stringify(o.pass)}. After ${JSON.stringify(o.after)}. Positions ${JSON.stringify(o.where)}.`);

r = await L.step('Resolution sequence and morale: press Rally again (retreat now complete); Equipment and ammunition: Service rifle, press Select', 'Rally after the retreat changes the morale state; Select changes the equipped weapon state', async () => {
  await selectActive('^Scout #1 ');
  await openSummaryIn(cc(), 'Resolution sequence and morale');
  o.moraleBefore = await seqLine(); o.rally = await press(btn('Rally')); o.moraleAfter = await seqLine(); o.rallyEv = (await ev()).details;
  await openSummaryIn(cc(), 'Equipment and ammunition');
  await choose(cc().locator('select[aria-label="Equipment instance"]'), 'cyan:unit:1:relay-scout:service-rifle');
  o.rifleBefore = await equipLines(); o.select = await press(btn('Select')); o.rifleAfter = await equipLines(); o.selectEv = await ev();
});
L.observe(`Morale "${o.moraleBefore}" -> Rally ${o.rally} -> "${o.moraleAfter}" ${JSON.stringify(o.rallyEv)}. Rifle ${JSON.stringify(o.rifleBefore)}; Select ${o.select} -> ${JSON.stringify(o.rifleAfter)}; ${JSON.stringify(o.selectEv)}.`);

o.moves = [];
r = await L.step('Advanced movement for Scout #1: Flight 2 inches east (12 / 4), then Climb 1.5 inches (13.5 / 4); a normal Commit move into contact with Amber Scout #4 (15 / 4); then Disengage back to 12 / 4. Pass any Overwatch interrupt each time', 'Flight, Climb and Disengage preview and commit', async () => {
  const w0 = await where(); o.start = w0;
  o.moves.push(await advanced('flight', 12, 4));
  o.moves.push(await advanced('climb', 13.5, 4));
  await selectActive('^Scout #1 '); o.contact = await moveTo(15, 4); o.contactPasses = await passInterrupts();
  o.moves.push(await advanced('disengage', 12, 4));
  o.whereAfter = await where();
});
L.observe(`Start ${JSON.stringify(o.start)}. ${o.moves.map(m => JSON.stringify(m)).join(' || ')}. Contact move ${JSON.stringify(o.contact)} passes ${JSON.stringify(o.contactPasses)}. Positions ${JSON.stringify(o.whereAfter)}.`);

o.forced = [];
r = await L.step('Forced movement with Scout #1 as actor and Amber Scout #4 as Target: Pull, then Push, then Retreat — read each preview and press Apply when enabled', 'Push, Pull and Retreat preview and apply', async () => {
  await selectActive('^Scout #1 '); await selectTarget('^Scout #4 ');
  await openSummaryIn(cc(), 'Advanced and forced movement');
  for (const f of ['pull', 'push', 'retreat']) {
    await selectActive('^Scout #1 '); await selectTarget('^Scout #4 ');
    await choose(cc().locator('select[aria-label="Forced movement"]'), f);
    const before = await mov(); const name = f[0].toUpperCase() + f.slice(1);
    const a = await press(btn('Apply ' + name)); const e = await ev(); const passes = await passInterrupts();
    o.forced.push({ f, preview: before.forcedLine, button: before.buttons?.filter(b => /^Apply/.test(b)), apply: a, ev: e.details, msgs: e.msgs, passes });
  }
  o.whereFinal = await where();
});
L.observe(`${o.forced.map(x => JSON.stringify(x)).join(' || ')}. Positions ${JSON.stringify(o.whereFinal)}.`);
o.errors = L.active.errors.map(e => e.kind + ': ' + e.detail.slice(0, 160));
o.interactions = L.active.interactions.map(x => x.number + ':' + (x.error ? x.error.slice(0, 120) : 'ok'));
return o;
