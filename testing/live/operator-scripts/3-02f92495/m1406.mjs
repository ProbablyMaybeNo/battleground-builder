// M14-06 - Rule configuration dialogs (Initiative, Reactions, Recovery, Resource costs, Action
// economy) in the setup's Rules & play view. Source: InitiativeEditor/ReactionEditor/
// RecoveryEditor/ResourceEditor/ActionEconomyEditor.tsx - each opens an AuthoringDialog with a
// Save and a Cancel; Esc closes via the dialog cancel event; summaries render from saved rules.
// Resource stat used: Vitality (1..25), a non-health stat.
if (L.active) return { aborted: 'mission active: ' + L.active.id };
const out = {};
const bp = () => P.locator('aside[id^="workspace-panel-"]');
const cs = () => bp().locator('section[aria-label="Battle start"]');
const dbtn = (t) => dlg().locator('button', { hasText: new RegExp('^\\s*' + t + '\\s*$') });
const sec = (label) => cs().locator(`section[aria-label="${label}"]`);
const summary = (label) => sec(label).evaluate(s => ({ lines: [...s.querySelectorAll('.property-line')].map(l => l.querySelector('span').textContent + ': ' + l.querySelector('b').textContent), hints: [...s.querySelectorAll(':scope > p.hint')].map(p => p.textContent.trim()) }));
const dialogState = () => P.evaluate(() => { const d = document.querySelector('dialog.authoring-dialog[open]'); return d ? { title: d.getAttribute('aria-label'), fields: [...d.querySelectorAll('input[type=number], select')].filter(e => e.getClientRects().length).map(e => e.getAttribute('aria-label') + '=' + (e.tagName === 'SELECT' ? e.selectedOptions[0]?.textContent : e.value)), switches: [...d.querySelectorAll('button[role="switch"]')].map(b => b.textContent.trim() + '=' + b.getAttribute('aria-checked')), saveDisabled: [...d.querySelectorAll('button')].filter(b => /^Save /.test(b.textContent.trim())).map(b => b.disabled), table: [...d.querySelectorAll('table tbody tr')].map(tr => [...tr.children].map(td => td.textContent).join(': ')) } : null; });
const open = async (label, btnText) => { await L.click(sec(label).locator('button', { hasText: new RegExp('^' + btnText + '$') })); await P.waitForTimeout(700); };
const esc = async () => { await P.keyboard.press('Escape'); await P.waitForTimeout(700); };
const brand = () => P.evaluate(() => document.querySelector('header small')?.textContent);
if ((await brand()) !== 'LIVE BATTLE') return { aborted: 'expected LIVE BATTLE', brand: await brand() };

L.startMission('M14-06');

let r = await L.step('Recorded setup: press "Back to board editor" to leave the live battle, open the Battle panel, press "Resume current setup" and open Rules & play', 'The setup configuration view is available', async () => {
  await L.click(P.locator('button', { hasText: /^Back to board editor$/ }).first()); await P.waitForTimeout(900);
  out.left = { brand: await brand(), status: await P.evaluate(() => document.querySelector('.status-notice')?.textContent) };
  await h.ensurePanel('Battle panel'); await P.waitForTimeout(700);
  await L.click(bp().locator('button', { hasText: /^Resume current setup$/ })); await P.waitForTimeout(900);
  await L.click(bp().locator('nav[aria-label="Battle setup views"] button', { hasText: /Rules & play/ })); await P.waitForTimeout(600);
  out.resumed = { brand: await brand(), config: await cs().locator('.section-label').first().textContent() };
});
L.observe(`Left the live battle: ${JSON.stringify(out.left)}. Resumed setup: ${JSON.stringify(out.resumed)}.`);

// ---- check 1: initiative -----------------------------------------------------------------
const c1 = {};
r = await L.step('Turn structure "Initiative units"; open Configure initiative, look at Save with no stat, choose Initiative stat Move and "Lowest first", then Save initiative', 'Save needs a stat; the saved stat and direction appear in the summary', async () => {
  await cs().locator('select[aria-label="Turn structure"]').selectOption('initiative-unit'); await P.waitForTimeout(400);
  c1.before = await summary('Initiative settings');
  c1.startBefore = await cs().locator('button', { hasText: /^Start battle$/ }).isDisabled();
  await open('Initiative settings', 'Configure initiative');
  c1.empty = await dialogState();
  await dlg().locator('select[aria-label="Initiative stat"]').selectOption({ label: 'Move' }); await P.waitForTimeout(200);
  await dlg().locator('select[aria-label="Initiative direction"]').selectOption('lowest'); await P.waitForTimeout(200);
  c1.filled = await dialogState();
  await L.click(dbtn('Save initiative')); await P.waitForTimeout(600);
  c1.after = await summary('Initiative settings');
  c1.startAfter = await cs().locator('button', { hasText: /^Start battle$/ }).isDisabled();
});
L.observe(`Summary before ${JSON.stringify(c1.before)} (Start disabled ${c1.startBefore}). Dialog with no stat ${JSON.stringify(c1.empty)}. Filled ${JSON.stringify(c1.filled)}. Summary after ${JSON.stringify(c1.after)} (Start disabled ${c1.startAfter}).`);
L.assess(1, (c1.empty?.title === 'Initiative ordering' && c1.empty.saveDisabled[0] === true && c1.filled.saveDisabled[0] === false && JSON.stringify(c1.after.lines) === '["Initiative stat: Move"]' && c1.after.hints.includes('Lowest first. All teams share one unit sequence.') && c1.startBefore === true && c1.startAfter === false) ? 'PASSED' : 'FAILED',
  `In Initiative units mode the summary read ${JSON.stringify(c1.before)} and Start battle was disabled (${c1.startBefore}). Configure initiative opened "${c1.empty?.title}" with ${JSON.stringify(c1.empty?.fields)}. Save initiative was disabled with no stat (${c1.empty?.saveDisabled?.[0]}), so Save needs a stat. Choosing Move and "Lowest first" enabled it, and saving updated the summary to ${JSON.stringify(c1.after)}. Start battle was then enabled (disabled: ${c1.startAfter}).`);

// ---- check 2: reactions, recovery, resource costs ------------------------------------------------
const c2 = { reactions: {}, recovery: {}, costs: {} };
r = await L.step('Configure reactions: type 0 then 11 into "Reactions per unit per round", turn on "After being attacked", set 2 and Save; reopen, change to 5 and Cancel; reopen, change to 7 and press Escape', 'Reactions clamp to 1..10, save, and Cancel/Esc discard edits', async () => {
  const R = c2.reactions; const f = () => dlg().locator('input[aria-label="Reactions per unit per round"]');
  R.before = await summary('Reaction settings');
  await open('Reaction settings', 'Configure reactions'); R.open = await dialogState();
  await setValue(f(), 0); R.low = await f().inputValue(); await setValue(f(), 11); R.high = await f().inputValue();
  await L.click(dlg().locator('button[role="switch"]', { hasText: /After being attacked/ })); await P.waitForTimeout(200);
  await setValue(f(), 2); R.filled = await dialogState();
  await L.click(dbtn('Save reactions')); await P.waitForTimeout(500); R.saved = await summary('Reaction settings');
  await open('Reaction settings', 'Configure reactions'); R.reopened = await dialogState(); await setValue(f(), 5); await L.click(dbtn('Cancel')); await P.waitForTimeout(500); R.cancelled = await summary('Reaction settings'); R.cancelClosed = !(await dialogState());
  await open('Reaction settings', 'Configure reactions'); await setValue(f(), 7); await esc(); R.escaped = await summary('Reaction settings'); R.escClosed = !(await dialogState());
});
L.observe(`Reactions: before ${JSON.stringify(c2.reactions.before.lines)}; dialog ${JSON.stringify(c2.reactions.open)}; typed 0 -> ${c2.reactions.low}, 11 -> ${c2.reactions.high}; filled ${JSON.stringify(c2.reactions.filled)}; saved ${JSON.stringify(c2.reactions.saved.lines)}; reopened ${JSON.stringify(c2.reactions.reopened?.fields)} ${JSON.stringify(c2.reactions.reopened?.switches)}; after Cancel ${JSON.stringify(c2.reactions.cancelled.lines)} (closed ${c2.reactions.cancelClosed}); after Esc ${JSON.stringify(c2.reactions.escaped.lines)} (closed ${c2.reactions.escClosed}).`);

r = await L.step('Configure resource recovery: turn on "Recover Vitality", amount 2, cap 20, Save; reopen, set amount 5, Cancel; reopen, set amount 9, press Escape', 'Recovery saves and its summary shows it; Cancel and Esc discard edits', async () => {
  const R = c2.recovery; const amt = () => dlg().locator('input[aria-label="Vitality recovery amount"]'), cap = () => dlg().locator('input[aria-label="Vitality recovery cap"]');
  R.before = await summary('Recovery settings');
  await open('Recovery settings', 'Configure resource recovery'); R.open = await dialogState();
  await L.click(dlg().locator('button[role="switch"]', { hasText: /Recover Vitality/ })); await P.waitForTimeout(300);
  await setValue(amt(), 2); await setValue(cap(), 20); R.filled = await dialogState();
  await L.click(dbtn('Save recovery')); await P.waitForTimeout(500); R.saved = await summary('Recovery settings');
  await open('Recovery settings', 'Configure resource recovery'); await setValue(amt(), 5); await L.click(dbtn('Cancel')); await P.waitForTimeout(500); R.cancelled = await summary('Recovery settings'); R.cancelClosed = !(await dialogState());
  await open('Recovery settings', 'Configure resource recovery'); await setValue(amt(), 9); await esc(); R.escaped = await summary('Recovery settings'); R.escClosed = !(await dialogState());
});
L.observe(`Recovery: before ${JSON.stringify(c2.recovery.before)}; dialog switches ${JSON.stringify(c2.recovery.open?.switches)}; filled ${JSON.stringify(c2.recovery.filled?.fields)}; saved ${JSON.stringify(c2.recovery.saved)}; after Cancel ${JSON.stringify(c2.recovery.cancelled)} (closed ${c2.recovery.cancelClosed}); after Esc ${JSON.stringify(c2.recovery.escaped)} (closed ${c2.recovery.escClosed}).`);

r = await L.step('Configure resource costs: for "Ranged attack" set Vitality cost 1 and Save; reopen, set 4, Cancel; reopen, set 6, press Escape', 'Resource costs save and show as configured; Cancel and Esc discard edits', async () => {
  const R = c2.costs; const f = () => dlg().locator('input[aria-label="Vitality cost"]');
  R.before = await summary('Resource settings');
  await open('Resource settings', 'Configure resource costs'); R.open = await dialogState();
  await setValue(f(), 1); R.filled = await dialogState();
  await L.click(dbtn('Save resource costs')); await P.waitForTimeout(500); R.saved = await summary('Resource settings');
  await open('Resource settings', 'Configure resource costs'); R.reopened = await dialogState(); await setValue(f(), 4); await L.click(dbtn('Cancel')); await P.waitForTimeout(500); R.cancelled = await summary('Resource settings');
  await open('Resource settings', 'Configure resource costs'); await setValue(f(), 6); await esc(); R.escaped = await summary('Resource settings'); R.escClosed = !(await dialogState());
  await open('Resource settings', 'Configure resource costs'); R.final = await dialogState(); await esc();
});
L.observe(`Resource costs: before ${JSON.stringify(c2.costs.before.lines)}; dialog fields ${JSON.stringify(c2.costs.open?.fields)}; after typing 1 the table read ${JSON.stringify(c2.costs.filled?.table?.slice(0, 3))}; saved ${JSON.stringify(c2.costs.saved.lines)}; reopened ${JSON.stringify(c2.costs.reopened?.fields)}; after Cancel ${JSON.stringify(c2.costs.cancelled.lines)}; after Esc ${JSON.stringify(c2.costs.escaped.lines)} (closed ${c2.costs.escClosed}); final dialog table ${JSON.stringify(c2.costs.final?.table?.slice(0, 3))}.`);
const RE = c2.reactions, RC = c2.recovery, CO = c2.costs;
L.assess(2, (RE.low === '1' && RE.high === '10' && JSON.stringify(RE.saved.lines) === '["Reactions: 2 per unit / round"]' && JSON.stringify(RE.cancelled.lines) === '["Reactions: 2 per unit / round"]' && JSON.stringify(RE.escaped.lines) === '["Reactions: 2 per unit / round"]' && RE.cancelClosed && RE.escClosed
  && JSON.stringify(RC.saved.lines) === '["Round recovery: Configured"]' && RC.saved.hints.includes('Vitality: +2, cap 20') && JSON.stringify(RC.cancelled) === JSON.stringify(RC.saved) && JSON.stringify(RC.escaped) === JSON.stringify(RC.saved) && RC.cancelClosed && RC.escClosed
  && JSON.stringify(CO.before.lines) === '["Resource costs: None"]' && JSON.stringify(CO.saved.lines) === '["Resource costs: Configured"]' && (CO.final?.table || []).some(t => t === 'Ranged attack: 1 Vitality') && JSON.stringify(CO.cancelled.lines) === '["Resource costs: Configured"]' && CO.escClosed) ? 'PASSED' : 'FAILED',
  `Reactions: the per-round field clamps to 1..10 (0 became ${RE.low} and 11 became ${RE.high}). With "After being attacked" on and 2 entered, Save showed ${JSON.stringify(RE.saved.lines)}. Changing it to 5 then Cancel, and to 7 then Escape, each closed the dialog (${RE.cancelClosed}/${RE.escClosed}) and left ${JSON.stringify(RE.escaped.lines)}. Recovery: "Recover Vitality" at +2 with cap 20 saved as ${JSON.stringify(RC.saved)}. Cancel (amount 5) and Escape (amount 9) each closed the dialog and left it unchanged. Resource costs: Ranged attack Vitality 1 changed the summary from ${JSON.stringify(CO.before.lines)} to ${JSON.stringify(CO.saved.lines)}, and the dialog table reads ${JSON.stringify((CO.final?.table || []).find(t => /^Ranged/.test(t)))}. Cancel (4) and Escape (6) closed without changing it.`);

// ---- check 3: action economy ----------------------------------------------------------------
const c3 = {};
const COSTS = [['Movement', 1], ['Ranged attack', 2], ['Melee attack', 2], ['Hacking', 3], ['Terrain interaction', 1], ['Objective capture', 2], ['Damage terrain', 3]];
r = await L.step('Configure action economy: Fixed allowance, Actions per activation 3, AP costs Movement 1, Ranged 2, Melee 2, Hacking 3, Terrain interaction 1, Objective capture 2, Damage terrain 3; Save. Then reopen, set the allowance source to Move and Save', 'Each setting saves and the summary reflects it', async () => {
  c3.before = await summary('Action economy settings');
  await open('Action economy settings', 'Configure action economy'); c3.open = await dialogState();
  await dlg().locator('select[aria-label="Action allowance source"]').selectOption(''); await P.waitForTimeout(200);
  await setValue(dlg().locator('input[aria-label="Actions per activation"]'), 3);
  for (const [l, v] of COSTS) await setValue(dlg().locator(`input[aria-label="${l} AP cost"]`), v);
  c3.filled = await dialogState();
  await L.click(dbtn('Save action economy')); await P.waitForTimeout(500); c3.saved = await summary('Action economy settings');
  await open('Action economy settings', 'Configure action economy'); c3.reopened = await dialogState();
  await dlg().locator('select[aria-label="Action allowance source"]').selectOption({ label: 'Move' }); await P.waitForTimeout(300); c3.statMode = await dialogState();
  await L.click(dbtn('Save action economy')); await P.waitForTimeout(500); c3.savedStat = await summary('Action economy settings');
});
L.observe(`Before ${JSON.stringify(c3.before)}; dialog ${JSON.stringify(c3.open?.fields)}; filled ${JSON.stringify(c3.filled?.fields)}; saved ${JSON.stringify(c3.saved)}; reopened ${JSON.stringify(c3.reopened?.fields)}; stat source fields ${JSON.stringify(c3.statMode?.fields)}; saved ${JSON.stringify(c3.savedStat)}.`);
const expectHint = 'Ranged attack: 2 AP · Melee attack: 2 AP · Hacking: 3 AP · Objective capture: 2 AP · Damage terrain: 3 AP. Other actions: 1 AP.';
L.assess(3, (JSON.stringify(c3.saved.lines) === '["Action allowance: 3 AP per unit"]' && c3.saved.hints.includes(expectHint) && (c3.reopened?.fields || []).includes('Actions per activation=3') && COSTS.every(([l, v]) => (c3.reopened?.fields || []).includes(`${l} AP cost=${v}`))
  && !(c3.statMode?.fields || []).some(f => /^Actions per activation/.test(f)) && JSON.stringify(c3.savedStat.lines) === '["Action allowance: Move"]' && c3.savedStat.hints.includes(expectHint)) ? 'PASSED' : 'FAILED',
  `The action economy saves the allowance source, actions per activation and all seven AP costs. The dialog lists ${JSON.stringify((c3.open?.fields || []).filter(f => / AP cost=/.test(f)).map(f => f.split('=')[0]))}. The summary went from ${JSON.stringify(c3.before)} to ${JSON.stringify(c3.saved)}, reflecting the fixed 3 AP and every non-1 cost. Reopening showed the saved values ${JSON.stringify(c3.reopened?.fields)}. Choosing "Move" as the allowance source hid "Actions per activation", and saving changed the summary to ${JSON.stringify(c3.savedStat.lines)} while the cost overrides stayed listed.`);

out.left = out.left; out.c1 = c1; out.c2 = { reactions: { low: RE.low, high: RE.high, saved: RE.saved, cancelled: RE.cancelled.lines, escaped: RE.escaped.lines }, recovery: { saved: RC.saved, cancelled: RC.cancelled, escaped: RC.escaped }, costs: { before: CO.before, saved: CO.saved, final: CO.final?.table } }; out.c3 = { before: c3.before, saved: c3.saved, savedStat: c3.savedStat, reopened: c3.reopened?.fields };
out.diagnostics = L.active.errors;
out.interactions = L.active.interactions.map(x => ({ n: x.number, error: x.error ?? null, observed: !!x.observed }));
out.assessments = Object.entries(L.active.assessments).map(([k, v]) => (Number(k) + 1) + ':' + v.status);
return out;
