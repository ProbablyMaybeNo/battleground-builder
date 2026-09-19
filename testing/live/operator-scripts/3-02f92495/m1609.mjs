// M16-09 - Resources, equipment, sequences and advanced movement (default authored package, Summed roll-over).
// Locators verified read-only first (st17.mjs). Source: MilestonePlay sections "Resource operations and recovery"
// (Resource pool, Transfer destination, Resource amount; Grant, Drain, Transfer, Rest / recover; "Full resource ledger
// / N"), "Equipment and ammunition" (Equipment instance; Charges / uses, Ammunition; Use item, Reload, Select),
// "Resolution sequence and morale" (Sequence; Start sequence against selected target; Manual dice + Record dice
// without reroll; Step outcome; Resolve current step; Trigger morale, Fail morale, Rally, Complete retreat; "Morale:"),
// "Advanced and forced movement" (Movement mode + combat Destination -> "Movement preview", Commit <mode>; Forced
// movement -> preview line, Apply <mode> on the combat Target).
if (L.active) return { aborted: 'mission active: ' + L.active.id };
const out = {};
const fill = async (loc, v) => { if ((await loc.count()) === 1 && await loc.isVisible()) { await setValue(loc, v); return true; } return false; };
const choose = async (loc, v) => { if ((await loc.count()) === 1 && await loc.isVisible()) { await loc.selectOption(v); await P.waitForTimeout(300); return true; } return false; };
const btn = (t) => cc().locator('button', { hasText: new RegExp('^' + t + '$') });
const pools = () => cc().evaluate(c => [...(c.querySelector('section[aria-label="Shared resource pools"]')?.querySelectorAll('.property-line') ?? [])].map(p => p.textContent));
const ledger = () => cc().evaluate(c => { const d = [...c.querySelectorAll('details')].find(x => /ledger/i.test(x.querySelector('summary')?.textContent ?? '')); return d ? { summary: d.querySelector('summary').textContent, last: [...d.querySelectorAll('p, li')].map(p => p.textContent).slice(-3) } : null; });
const equip = () => cc().evaluate(c => { const sel = c.querySelector('select[aria-label="Equipment instance"]'); const box = sel?.closest('details'); return { chosen: sel?.selectedOptions[0]?.textContent, lines: box ? [...box.querySelectorAll('.property-line')].map(p => p.textContent) : null, notes: box ? [...box.querySelectorAll('.hazard-note')].map(p => p.textContent) : null, buttons: box ? [...box.querySelectorAll('button')].map(b => b.textContent.trim() + ':' + (b.disabled ? 'disabled' : 'enabled')) : null }; });
const seq = () => cc().evaluate(c => { const sel = c.querySelector('select[aria-label="Sequence"]'); const box = sel?.closest('details'); return box ? { hints: [...box.querySelectorAll('p.hint')].map(p => p.textContent), fields: [...box.querySelectorAll('input, select')].map(e => e.getAttribute('aria-label')), buttons: [...box.querySelectorAll('button')].map(b => b.textContent.trim() + ':' + (b.disabled ? 'disabled' : 'enabled')) } : null; });
const mov = () => cc().evaluate(c => { const sel = c.querySelector('select[aria-label="Movement mode"]'); const box = sel?.closest('details'); return box ? { preview: box.querySelector('[aria-label="Movement preview"]')?.textContent ?? null, forcedLine: [...box.querySelectorAll('p')].map(p => p.textContent).find(t => /destination|elimination|range|target|Choose|must|within/i.test(t)) ?? null, buttons: [...box.querySelectorAll('button')].map(b => b.textContent.trim() + ':' + (b.disabled ? 'disabled' : 'enabled')) } : null; });
const ev = async () => { const s = await bstate(); return { latest: s.latest?.summary, details: s.latest?.details, msgs: await msgs(), unit: s.unitHint }; };
const setDest = async (x, y) => { await openSummaryIn(cc(), 'Movement'); await fill(cc().locator('input[aria-label="Destination X"]'), x); await fill(cc().locator('input[aria-label="Destination Y"]'), y); await fill(cc().locator('input[aria-label="Destination Z"]'), 0); };
const pre = await bstate();
if (!['LIVE BATTLE', 'BATTLE SETUP', 'BOARD EDITOR'].includes(pre.brand)) return { aborted: 'precondition', pre: pre.brand };

L.startMission('M16-09');

let r = await L.step('Recorded setup: load a fresh Summed roll-over reference battle; select Scout #1 (Cyan, 5 / 7) as Active unit and Amber Scout #3 (16 / 2) as Target', 'A fresh battle with the default authored package', async () => {
  await h.ensurePanel('Battle panel'); await P.waitForTimeout(500);
  out.load = await loadRef('Summed roll-over');
  await selectActive('^Scout #1 '); await selectTarget('^Scout #3 ');
  out.start = { unit: (await bstate()).unitHint, target: (await bstate()).target?.label, pools: await pools(), ledger: await ledger() };
});
L.observe(`Load ${JSON.stringify(out.load)}. ${JSON.stringify(out.start)}.`);

const R = [];
r = await L.step('Resource operations and recovery: Resource pool Cyan command, amount 2: Grant; amount 1: Drain; Transfer destination Amber command, amount 1: Transfer; then Rest / recover. Read the pools and the Full resource ledger after each', 'Each operation changes the pools and adds ledger entries', async () => {
  await openSummaryIn(cc(), 'Resource operations and recovery');
  await choose(cc().locator('select[aria-label="Resource pool"]'), 'command:cyan');
  await fill(cc().locator('input[aria-label="Resource amount"]'), 2); R.push({ op: 'Grant 2', press: await press(btn('Grant')), pools: await pools(), ledger: await ledger(), ev: (await ev()).details });
  await fill(cc().locator('input[aria-label="Resource amount"]'), 1); R.push({ op: 'Drain 1', press: await press(btn('Drain')), pools: await pools(), ledger: await ledger(), ev: (await ev()).details });
  await choose(cc().locator('select[aria-label="Transfer destination"]'), 'command:amber');
  R.push({ op: 'Transfer 1 to Amber', press: await press(btn('Transfer')), pools: await pools(), ledger: await ledger(), ev: (await ev()).details });
  R.push({ op: 'Rest / recover', press: await press(btn('Rest \\/ recover')), pools: await pools(), ledger: await ledger(), ev: (await ev()).details });
});
L.observe(R.map(x => `${x.op} ${x.press}: pools ${JSON.stringify(x.pools)}, ledger ${JSON.stringify(x.ledger)}, event ${JSON.stringify(x.ev)}`).join(' || '));

const E = [];
r = await L.step('Equipment and ammunition: Service rifle — Use item (on Amber Scout #3), then Reload; then Medkit, Shield and Utility tool — read each and press Use item / Select where enabled', 'Use item, Reload and Select change charges and ammunition', async () => {
  await openSummaryIn(cc(), 'Equipment and ammunition');
  await choose(cc().locator('select[aria-label="Equipment instance"]'), 'cyan:unit:1:relay-scout:service-rifle');
  E.push({ step: 'rifle start', ...(await equip()) });
  E.push({ step: 'Use item', press: await press(btn('Use item')), ...(await equip()), ev: (await ev()).details });
  E.push({ step: 'Reload', press: await press(btn('Reload')), ...(await equip()), ev: (await ev()).details });
  for (const id of ['example.medkit', 'example.shield', 'example.tool']) {
    await choose(cc().locator('select[aria-label="Equipment instance"]'), 'cyan:unit:1:relay-scout:' + id);
    const before = await equip();
    const sel = before.buttons?.includes('Select:enabled') ? await press(btn('Select')) : 'not offered';
    const afterSel = await equip();
    const use = afterSel.buttons?.includes('Use item:enabled') ? await press(btn('Use item')) : 'not available';
    E.push({ step: id, before, select: sel, afterSelect: afterSel.lines, use, after: await equip(), ev: (await ev()).details });
  }
});
L.observe(E.map(x => JSON.stringify(x)).join(' || '));

const S = { trail: [] };
r = await L.step('Resolution sequence and morale: Sequence "Attack, defense and injury"; Start sequence against the selected target (Amber Scout #3); for each pending step record one manual die (4) if asked, choose an outcome (attack: success, then failure) and Resolve current step until the sequence completes; then press Trigger morale, Fail morale, Rally and Complete retreat, reading the morale line after each', 'The sequence completes, and the morale buttons change the morale state', async () => {
  await openSummaryIn(cc(), 'Resolution sequence and morale');
  await choose(cc().locator('select[aria-label="Sequence"]'), 'attack-defense-injury');
  S.start = await press(btn('Start sequence against selected target')); S.afterStart = await seq();
  for (let i = 0; i < 6; i++) {
    const st = await seq(); const pending = (st?.hints || []).find(t => /^Pending step:/.test(t)); if (!pending) break;
    const dice = cc().locator('input[aria-label^="Manual dice ("]');
    let rec = null; if ((await dice.count()) === 1 && await dice.isVisible()) { await setValue(dice, '4'); rec = await press(btn('Record dice without reroll')); }
    await choose(cc().locator('select[aria-label="Step outcome"]'), i === 0 ? 'success' : 'failure');
    const res = await press(btn('Resolve current step'));
    S.trail.push({ pending, record: rec, resolve: res, ev: (await ev()).details });
  }
  S.after = await seq();
  S.morale = [];
  for (const t of ['Trigger morale', 'Fail morale', 'Rally', 'Complete retreat']) { const p = await press(btn(t)); S.morale.push({ t, p, line: ((await seq())?.hints || []).find(x => /^Morale:/.test(x)), ev: (await ev()).details }); }
});
L.observe(`Start ${S.start}: ${JSON.stringify(S.afterStart)}. Trail ${JSON.stringify(S.trail)}. After ${JSON.stringify(S.after)}. Morale ${JSON.stringify(S.morale)}.`);

const M = [];
r = await L.step('Advanced and forced movement for Scout #1: Climb to 8 / 4, Jump to 10 / 4, Flight to 12 / 4 and Disengage to 14 / 4.5 (Destination fields + Movement mode, read the preview, then Commit); then with Amber Scout #4 (16 / 4) as Target, choose Push, Pull and Retreat in turn, read each preview and Apply', 'Each movement mode previews and commits; each forced movement previews and applies', async () => {
  await openSummaryIn(cc(), 'Advanced and forced movement');
  for (const [mode, x, y] of [['climb', 8, 4], ['jump', 10, 4], ['flight', 12, 4], ['disengage', 14, 4.5]]) {
    await selectActive('^Scout #1 '); await setDest(x, y);
    await choose(cc().locator('select[aria-label="Movement mode"]'), mode);
    const before = await mov();
    const name = mode[0].toUpperCase() + mode.slice(1);
    const c = await press(btn('Commit ' + name));
    M.push({ mode, dest: [x, y], preview: before.preview, commit: c, ev: await ev() });
  }
  await selectActive('^Scout #1 '); await selectTarget('^Scout #4 ');
  for (const f of ['push', 'pull', 'retreat']) {
    await choose(cc().locator('select[aria-label="Forced movement"]'), f);
    const before = await mov(); const name = f[0].toUpperCase() + f.slice(1);
    const a = await press(btn('Apply ' + name));
    M.push({ forced: f, preview: before.forcedLine, buttons: before.buttons?.filter(b => /^Apply/.test(b)), apply: a, ev: await ev(), target: (await bstate()).target?.label });
  }
});
L.observe(M.map(x => JSON.stringify(x)).join(' || '));

out.R = R; out.E = E; out.S = S; out.M = M;
out.diagnostics = L.active.errors;
out.interactions = L.active.interactions.map(x => ({ n: x.number, error: x.error ?? null }));
return out;
