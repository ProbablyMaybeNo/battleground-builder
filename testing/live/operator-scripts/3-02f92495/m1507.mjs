// M15-07 - Reactions. Recorded setup: a fresh whole-team "QA Reaction Battle" (QA Squad Team vs
// Team Bravo, lines 3 inches apart) with Configure reactions: After being attacked + After enemy
// movement, 1 per unit per round. Source: ReactionEditor, ReactionWindow ("REACTION / i OF n",
// "<team> chooses: <unit> may return fire at <target> after movement. Other actions are waiting.",
// "Remaining this round", "Reaction weapon", Return fire / Pass reaction), battleRuntime openReaction
// (enemies with a ranged line to the mover), react/passReaction ("Reaction passed.", "Reaction attack
// resolved.", "<unit> uses its reaction; normal AP is unchanged."), any other action while pending ->
// "Resolve the pending reaction window first."; CombatPanel canAct is false while a reaction is pending;
// combat.save writes nexus.battle.runtime.v1 (no autosave), loadSaved -> "Battle restored with its original state.".
if (L.active) return { aborted: 'mission active: ' + L.active.id };
const coords = await import('file:///C:/Users/Admin/AppData/Local/Temp/claude/D--AI-Workstation-Battleground-builder/02f92495-899e-49be-a155-e4fc77b77c8d/scratchpad/coords2.mjs?v=1402');
const cal = ctx.vars.cal14; if (!cal) return { aborted: 'no calibration' };
const scr = (x, y) => coords.screenFor(cal, x, y);
const out = {};
const clickAt = async (x, y) => { const s = scr(x, y); await P.mouse.move(s.sx, s.sy, { steps: 12 }); await P.waitForTimeout(300); await P.mouse.down(); await P.waitForTimeout(60); await P.mouse.up(); await P.waitForTimeout(800); };
const moveHint = () => cc().evaluate(c => { const det = [...c.querySelectorAll('details')].find(d => d.querySelector('summary')?.textContent === 'Movement'); return det?.nextElementSibling?.textContent ?? null; });
const msgs = () => P.evaluate(() => { const c = document.querySelector('aside[id^="workspace-panel-"] section[aria-label="Combat controls"]'); return c ? [...c.querySelectorAll(':scope > p[role="alert"], :scope > p[role="status"]')].map(p => (p.getAttribute('role') === 'alert' ? 'ALERT: ' : 'STATUS: ') + p.textContent.trim()) : null; });
const rwSnap = () => P.evaluate(() => { const s = document.querySelector('section[aria-label="Pending reaction"]'); if (!s) return null; const sel = s.querySelector('select[aria-label="Reaction weapon"]'); return { label: s.querySelector('.section-label')?.textContent, hint: s.querySelector('p.hint')?.textContent, lines: [...s.querySelectorAll('.property-line')].map(p => p.textContent), weapon: sel ? { value: sel.value, label: sel.selectedOptions[0]?.textContent ?? null, options: [...sel.options].map(o => o.textContent) } : null, buttons: [...s.querySelectorAll('button')].map(b => b.textContent.trim() + ':' + (b.disabled ? 'disabled' : 'enabled')), alert: s.querySelector('[role="alert"]')?.textContent ?? null }; });
const rwBtn = (t) => P.locator('section[aria-label="Pending reaction"] button', { hasText: new RegExp('^' + t + '$') });
const visibleButtons = () => cc().evaluate(c => [...c.querySelectorAll('button')].filter(b => b.offsetParent !== null && !b.closest('section[aria-label="Pending reaction"]')).map(b => b.textContent.trim().replace(/\s+/g, ' ') + ':' + (b.disabled ? 'disabled' : 'enabled')));
const safe = async (loc) => { if (await loc.count() && await loc.isVisible() && await loc.isEnabled()) { await L.click(loc); await actWait(); return true; } return false; };
const pre = await bstate();
if (!['LIVE BATTLE', 'BATTLE SETUP'].includes(pre.brand)) return { aborted: 'precondition', pre: pre.brand };

L.startMission('M15-07');

let r = await L.step('Recorded setup: Back to board editor; begin a fresh "QA Reaction Battle" (Team Bravo + QA Squad Team), deploy QA Squad Team at 10,22 / 12,22 / 14,22 / 16,22 and Team Bravo at 10,25 / 12,25 / 14,25 / 16,25; in Rules & play set Whole team, Configure reactions (After being attacked on, After enemy movement on, 1 per unit per round), Seed 7, and Start battle', 'A fresh whole-team battle is live with reactions on', async () => {
  await L.click(P.locator('button', { hasText: /^Back to board editor$/ }).first()); await P.waitForTimeout(900);
  await h.ensurePanel('Battle panel'); await P.waitForTimeout(800);
  const teamBtn = (n) => bp().locator('.entity-list button').filter({ hasText: new RegExp('^' + n + '\\d+ units') });
  for (const [n, want] of [['Faction team', false], ['Team Alpha', false], ['Team Bravo', true], ['QA Squad Team', true], ['QA Squad Team Copy', false]]) { const b = teamBtn(n); if (((await b.getAttribute('aria-pressed')) === 'true') !== want) { await L.click(b); await P.waitForTimeout(250); } }
  await setValue(bp().locator('textarea[aria-label="Battle name"]'), 'QA Reaction Battle');
  await L.click(bp().locator('button', { hasText: /^Begin setup$/ })); await P.waitForTimeout(1200);
  const roster = await bp().evaluate(a => [...a.querySelectorAll('.deployment-roster button')].map(b => b.querySelector('span:not(.color-dot)')?.childNodes[0]?.textContent));
  const cells = [[10, 22], [12, 22], [14, 22], [16, 22], [10, 25], [12, 25], [14, 25], [16, 25]];
  const qa = roster.map((t, i) => [t, i]).filter(([t]) => t === 'QA Squad Team').map(([, i]) => i), bravo = roster.map((t, i) => [t, i]).filter(([t]) => t === 'Team Bravo').map(([, i]) => i);
  for (const [i, [x, y]] of [...qa.map((i, k) => [i, cells[k]]), ...bravo.map((i, k) => [i, cells[4 + k]])]) { await L.click(bp().locator('.deployment-roster button').nth(i)); await P.waitForTimeout(250); await L.click(bp().locator('section[aria-label="Selected unit"] button', { hasText: /Arm placement/ })); await P.waitForTimeout(250); await clickAt(x, y); }
  out.deployed = await bp().evaluate(a => a.querySelector('details[aria-label="Deployment readiness"] summary')?.textContent ?? null);
  await L.click(bp().locator('nav[aria-label="Battle setup views"] button', { hasText: /Rules & play/ })); await P.waitForTimeout(500);
  await cs().locator('select[aria-label="Turn structure"]').selectOption('team'); await P.waitForTimeout(200);
  const rs = cs().locator('section[aria-label="Reaction settings"]');
  out.reactionsBefore = (await rs.locator('.property-line').textContent()).trim();
  await L.click(rs.locator('button', { hasText: /^Configure reactions$/ })); await P.waitForTimeout(400);
  for (const t of ['After being attacked', 'After enemy movement']) { const sw = dlg().locator('button[role="switch"]', { hasText: t }); if ((await sw.getAttribute('aria-checked')) !== 'true') { await L.click(sw); await P.waitForTimeout(150); } }
  await setValue(dlg().locator('input[aria-label="Reactions per unit per round"]'), 1);
  out.dialog = await dlg().evaluate(d => ({ switches: [...d.querySelectorAll('button[role="switch"]')].map(b => b.textContent.trim() + '=' + b.getAttribute('aria-checked')), perRound: d.querySelector('input[aria-label="Reactions per unit per round"]')?.value }));
  await L.click(dlg().locator('button', { hasText: /^Save reactions$/ })); await P.waitForTimeout(400);
  out.reactionsAfter = (await rs.locator('.property-line').textContent()).trim();
  await setValue(cs().locator('input[aria-label="Seed"]'), 7);
  out.rulesRead = await cs().evaluate(s => Object.fromEntries(['Damage', 'Armor stat', 'Health stat', 'Ranged range', 'Actions per unit'].map(l => [l, s.querySelector(`[aria-label="${l}"]`)?.value ?? null])));
  await L.click(cs().locator('button', { hasText: /^Start battle$/ })); await P.waitForTimeout(1800);
  out.start = await bstate();
  out.startMsgs = await P.evaluate(() => [...document.querySelectorAll('section[aria-label="Battle start"] [role="alert"], section[aria-label="Battle start"] [role="status"]')].map(p => p.textContent));
});
if (out.start?.brand !== 'LIVE BATTLE') return { stop: 'battle did not start; mission left IN PROGRESS', out };
L.observe(`Deployment "${out.deployed}". Reactions ${out.reactionsBefore} -> dialog ${JSON.stringify(out.dialog)} -> "${out.reactionsAfter}". Rules read ${JSON.stringify(out.rulesRead)}. Battle: ${out.start.brand}, ${out.start.header}, ${JSON.stringify(out.start.liveStatus)}.`);

// ---- check 1: a move opens the reaction window ---------------------------------------------
const bravoTurn = /Bravo/.test(out.start.liveStatus?.[0] || '');
const U = bravoTurn ? { re: '^Bravo Scout #', name: 'Bravo Scout', to: [18.25, 25.75] } : { re: '^QA Ranger Copy #', name: 'QA Ranger Copy', to: [18.25, 22.75] };
out.U = U;
const c1 = {};
r = await L.step(`Active unit ${U.name}: type Destination ${U.to.join(' / ')} / 0, Preview move and Commit move`, 'The move resolves and opens "Pending reaction" naming the responder, weapon and remaining reactions', async () => {
  await selectActive(U.re);
  c1.unitBefore = (await bstate()).unitHint;
  for (const [l, v] of [['Destination X', U.to[0]], ['Destination Y', U.to[1]], ['Destination Z', 0]]) await setValue(cc().locator(`input[aria-label="${l}"]`), v);
  if (await cbtn('Preview move').isEnabled()) { await L.click(cbtn('Preview move')); await P.waitForTimeout(800); }
  c1.preview = await moveHint();
  c1.committed = await safe(cbtn('Commit move'));
  await P.waitForTimeout(500);
  const s = await bstate(); c1.after = { unit: s.unitHint, latest: s.latest?.summary, details: s.latest?.details };
  c1.window = await rwSnap();
});
L.observe(`${U.name} "${c1.unitBefore}"; preview "${c1.preview}"; committed ${c1.committed}; after ${JSON.stringify(c1.after)}. Reaction window: ${JSON.stringify(c1.window)}.`);
if (!c1.window) return { stop: 'no reaction window; mission left IN PROGRESS', out, c1 };
const n = Number(/OF (\d+)/.exec(c1.window.label || '')?.[1] ?? 0);

// ---- check 2a: other actions are refused while the window is pending --------------------------
const c2 = {};
r = await L.step('With the reaction pending, read the Combat controls; try Preview move to 18.25 / 20 / 0 and press "Rest / recover" if it is visible and enabled', 'Normal actions are disabled or refused until the window closes', async () => {
  c2.buttons = await visibleButtons();
  c2.b = (await bstate()).buttons;
  c2.before = { unit: (await bstate()).unitHint, latest: (await bstate()).latest?.summary, window: (await rwSnap())?.label };
  for (const [l, v] of [['Destination X', 18.25], ['Destination Y', 20], ['Destination Z', 0]]) await setValue(cc().locator(`input[aria-label="${l}"]`), v);
  c2.previewEnabled = await cbtn('Preview move').isEnabled();
  c2.previewClicked = await safe(cbtn('Preview move'));
  c2.previewHint = await moveHint();
  const rest = cc().locator('button', { hasText: /^Rest \/ recover$/ });
  c2.restState = (await rest.count()) ? ((await rest.isVisible()) ? ((await rest.isEnabled()) ? 'enabled' : 'disabled') : 'hidden') : 'absent';
  c2.restClicked = await safe(rest);
  await P.waitForTimeout(400);
  c2.msgs = await msgs();
  c2.after = { unit: (await bstate()).unitHint, latest: (await bstate()).latest?.summary, window: (await rwSnap())?.label };
});
L.observe(`Visible Combat controls buttons: ${JSON.stringify(c2.buttons)}. Preview move enabled ${c2.previewEnabled} (clicked ${c2.previewClicked}); hint "${c2.previewHint}". Rest / recover ${c2.restState} (clicked ${c2.restClicked}). Messages ${JSON.stringify(c2.msgs)}. State ${JSON.stringify(c2.before)} -> ${JSON.stringify(c2.after)}.`);

// ---- check 2b: Pass reaction (only when a second responder remains for the save test) ----------
const c2p = {};
if (n >= 2) {
  r = await L.step('Press "Pass reaction" for the first responder', 'The pass is logged as "Reaction passed." and the window moves to the next responder', async () => {
    c2p.before = await rwSnap();
    c2p.clicked = await safe(rwBtn('Pass reaction'));
    await P.waitForTimeout(400);
    const s = await bstate(); c2p.latest = { summary: s.latest?.summary, details: s.latest?.details };
    c2p.after = await rwSnap();
  });
  L.observe(`Before ${JSON.stringify(c2p.before?.label)} / "${c2p.before?.hint}". Pass clicked ${c2p.clicked}; latest ${JSON.stringify(c2p.latest)}; window now ${JSON.stringify(c2p.after)}.`);
}

// ---- check 3: save, reload, load --------------------------------------------------------------
const c3 = {};
r = await L.step('With the reaction still pending, press Save; reload the page; open the Battle panel and press "Load saved battle"', 'The restored battle shows the same pending reaction decision', async () => {
  c3.before = await rwSnap(); c3.beforeUnit = (await bstate()).unitHint;
  c3.saveClicked = await safe(cc().locator('button', { hasText: /^Save$/ }));
  c3.saveMsgs = await msgs();
  c3.stored = await P.evaluate(() => { const r = JSON.parse(localStorage.getItem('nexus.battle.runtime.v1') || 'null'); return r ? { reaction: r.reaction ?? null, status: r.status, round: r.round } : null; });
  await P.reload({ waitUntil: 'load' }); await P.waitForTimeout(2500);
  c3.afterReload = { brand: (await bstate()).brand, window: await rwSnap() };
  await h.ensurePanel('Battle panel'); await P.waitForTimeout(800);
  let load = P.locator('button', { hasText: /^Load saved battle$/ });
  const visible = async () => { for (let i = 0; i < await load.count(); i++) if (await load.nth(i).isVisible()) return load.nth(i); return null; };
  let btn = await visible();
  if (!btn) { const sum = P.locator('summary', { hasText: /^Battle files and examples$/ }); if (await sum.count() && await sum.first().isVisible()) { await L.click(sum.first()); await P.waitForTimeout(300); btn = await visible(); } }
  c3.loadFound = !!btn;
  if (btn && await btn.isEnabled()) { await L.click(btn); await P.waitForTimeout(1500); c3.loadClicked = true; }
  const s = await bstate(); c3.after = await rwSnap(); c3.afterState = { brand: s.brand, header: s.header, live: s.liveStatus, unit: s.unitHint, messages: await msgs() };
});
L.observe(`Before save: window ${JSON.stringify(c3.before)}. Save clicked ${c3.saveClicked}; messages ${JSON.stringify(c3.saveMsgs)}; stored ${JSON.stringify(c3.stored)}. After reload: ${JSON.stringify(c3.afterReload)}. Load saved battle found ${c3.loadFound}, clicked ${!!c3.loadClicked}. After load: window ${JSON.stringify(c3.after)}; state ${JSON.stringify(c3.afterState)}.`);

// ---- check 2c: Return fire ----------------------------------------------------------------------
const c2r = {};
r = await L.step('Press "Return fire" with the default reaction weapon', 'A reaction attack resolves, uses the reaction allowance and leaves normal AP unchanged', async () => {
  c2r.before = await rwSnap();
  c2r.clicked = await safe(rwBtn('Return fire'));
  await P.waitForTimeout(600);
  const s = await bstate(); c2r.latest = { summary: s.latest?.summary, details: s.latest?.details }; c2r.window = await rwSnap(); c2r.msgs = await msgs();
});
L.observe(`Before ${JSON.stringify(c2r.before)}. Return fire clicked ${c2r.clicked}; latest ${JSON.stringify(c2r.latest)}; window now ${JSON.stringify(c2r.window)}; messages ${JSON.stringify(c2r.msgs)}.`);

// Pass check 2b if it could not run before the save (a single responder): trigger a second move.
if (n < 2) {
  r = await L.step(`Move ${U.name} again (Destination ${U.to[0]} / ${U.to[1] - 0.75} / 0) to open a new window, then press "Pass reaction"`, 'The pass is logged as "Reaction passed."', async () => {
    for (const [l, v] of [['Destination X', U.to[0]], ['Destination Y', U.to[1] - 0.75], ['Destination Z', 0]]) await setValue(cc().locator(`input[aria-label="${l}"]`), v);
    if (await cbtn('Preview move').isEnabled()) { await L.click(cbtn('Preview move')); await P.waitForTimeout(800); }
    c2p.move = await safe(cbtn('Commit move')); await P.waitForTimeout(400);
    c2p.before = await rwSnap();
    c2p.clicked = await safe(rwBtn('Pass reaction')); await P.waitForTimeout(400);
    const s = await bstate(); c2p.latest = { summary: s.latest?.summary, details: s.latest?.details }; c2p.after = await rwSnap();
  });
  L.observe(`Second move committed ${c2p.move}; window ${JSON.stringify(c2p.before)}; Pass clicked ${c2p.clicked}; latest ${JSON.stringify(c2p.latest)}; window now ${JSON.stringify(c2p.after)}.`);
}

out.c1 = c1; out.n = n; out.c2 = c2; out.c2p = c2p; out.c3 = c3; out.c2r = c2r;
out.diagnostics = L.active.errors;
out.interactions = L.active.interactions.map(x => ({ n: x.number, error: x.error ?? null, observed: !!x.observed }));
return out;
