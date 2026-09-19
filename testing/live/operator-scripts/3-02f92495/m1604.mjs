// M16-04 - Reserves and reinforcement. Reference battles: Cyan Scout #2 is a manual reserve (entry zone
// "Reinforcement entry" 1-4 x 1-4, capacity 1). Source: ReserveControls (Reserve unit / Reserve entry zone selects,
// Reserve X/Y/Z, "Pick reserve position on board", "Confirm reserve deployment", "Attempt automatic reserve
// entry"), scenarioRuntime reservePlacementError ("Keep the entire base inside the entry zone.", capacity,
// occupancy) and reserveDeploymentError ("Only the active team may deploy its reserves.", "Resolve the pending
// action or reaction before deploying reserves.", "Finish the active group before deploying reserves.").
if (L.active) return { aborted: 'mission active: ' + L.active.id };
const out = {};
const rs = () => P.locator('section[aria-label="Reserve reinforcements"]');
const resSnap = () => P.evaluate(() => { const sc = document.querySelector('section[aria-label="Scenario, terrain and objectives"]'); const s = document.querySelector('section[aria-label="Reserve reinforcements"]'); if (!s) return { section: null, noneText: sc ? [...sc.querySelectorAll('p.hint')].map(p => p.textContent).find(t => /reserve/i.test(t)) ?? null : null }; const sel = (l) => { const e = s.querySelector(`select[aria-label="${l}"]`); return e ? { value: e.selectedOptions[0]?.textContent, options: [...e.options].map(o => o.textContent) } : null; }; return { unit: sel('Reserve unit'), zone: sel('Reserve entry zone'), fields: ['Reserve X', 'Reserve Y', 'Reserve Z'].map(l => s.querySelector(`input[aria-label="${l}"]`)?.value ?? null), hints: [...s.querySelectorAll('p.hint')].map(p => p.textContent), buttons: [...s.querySelectorAll('button')].map(b => b.textContent.trim() + ':' + (b.disabled ? 'disabled' : 'enabled')) }; });
const setRes = async (x, y) => { for (const [l, v] of [['Reserve X', x], ['Reserve Y', y]]) { const inp = rs().locator(`input[aria-label="${l}"]`); if ((await inp.count()) === 1 && await inp.isVisible()) await setValue(inp, v); } await P.waitForTimeout(250); };
const unitList = async () => (await bstate()).active?.options;
const pre = await bstate();
if (!['LIVE BATTLE', 'BATTLE SETUP', 'BOARD EDITOR'].includes(pre.brand)) return { aborted: 'precondition', pre: pre.brand };

L.startMission('M16-04');

const c1 = {};
let r = await L.step('Load the Summed roll-over reference battle (Cyan to act); read the Reserve reinforcements controls; press "Pick reserve position on board" and click the middle of the board', 'The Reserve unit and entry zone selects are shown, and a board pick previews a position', async () => {
  await h.ensurePanel('Battle panel'); await P.waitForTimeout(500);
  c1.load = await loadRef('Summed roll-over');
  c1.before = await resSnap();
  c1.arm = await press(rs().locator('button', { hasText: /^Pick reserve position on board$/ }));
  c1.armed = await resSnap();
  const box = await P.evaluate(() => { const r = document.querySelector('canvas').getBoundingClientRect(); return { x: r.left + r.width * 0.62, y: r.top + r.height * 0.5 }; });
  await P.mouse.move(box.x, box.y, { steps: 10 }); await P.waitForTimeout(250); await P.mouse.down(); await P.waitForTimeout(60); await P.mouse.up(); await P.waitForTimeout(800);
  c1.picked = await resSnap();
});
L.observe(`Load ${JSON.stringify(c1.load)}. Before ${JSON.stringify(c1.before)}. Arm ${c1.arm}: ${JSON.stringify(c1.armed)}. After a board click: ${JSON.stringify(c1.picked)}.`);

const c2 = {};
r = await L.step('Set Reserve X/Y to 6 / 2.5 (outside the entry zone); then to 2.5 / 2.5 (inside it) and press "Confirm reserve deployment"', 'An out-of-zone position is refused with its reason; a legal one places Scout #2', async () => {
  await setRes(6, 2.5); c2.out = await resSnap();
  await setRes(2.5, 2.5); c2.inside = await resSnap();
  c2.confirm = await press(rs().locator('button', { hasText: /^Confirm reserve deployment$/ }));
  const s = await bstate(); c2.after = { latest: s.latest?.summary, details: s.latest?.details, msgs: await msgs(), reserve: await resSnap() };
  await selectActive('^Scout #2 '); c2.unit = (await bstate()).unitHint;
});
L.observe(`Out of zone: ${JSON.stringify(c2.out)}. Inside: ${JSON.stringify(c2.inside)}. Confirm ${c2.confirm}: ${JSON.stringify(c2.after)}. Scout #2 now "${c2.unit}".`);

const c3 = {};
r = await L.step('Reload the Summed roll-over battle; press End turn (Cyan) and read the Cyan reserve during Amber\'s turn; End turn (Amber); in round 2 press "Attempt automatic reserve entry"', 'Out of turn the reserve shows its unavailable reason; automatic entry deploys it when allowed', async () => {
  c3.load = await loadRef('Summed roll-over');
  c3.end1 = await press(endTurnBtn()); c3.outOfTurn = { live: (await bstate()).liveStatus, reserve: await resSnap() };
  c3.end2 = await press(endTurnBtn()); c3.round2 = { header: (await bstate()).header, live: (await bstate()).liveStatus, reserve: await resSnap() };
  c3.auto = await press(rs().locator('button', { hasText: /^Attempt automatic reserve entry$/ }));
  const s = await bstate(); c3.afterAuto = { latest: s.latest?.summary, details: s.latest?.details, msgs: await msgs(), reserve: await resSnap() };
  await selectActive('^Scout #2 '); c3.unit = (await bstate()).unitHint;
});
L.observe(`Load ${JSON.stringify(c3.load)}. End turn ${c3.end1}; out of turn ${JSON.stringify(c3.outOfTurn)}. End turn ${c3.end2}; round 2 ${JSON.stringify(c3.round2)}. Automatic entry ${c3.auto}: ${JSON.stringify(c3.afterAuto)}. Scout #2 "${c3.unit}".`);

const c4 = {};
r = await L.step('Load the Success pool reference battle (alternating units, Cyan first); activate Scout #1 and read the reserve; move it to 7.5 / 10 and press "pickup objective" (a checked objective) and read the reserve while the check is pending', 'With a unit active or a pending action, the reserve shows its unavailable reason', async () => {
  c4.load = await loadRef('Success pool');
  c4.idle = await resSnap();
  await selectActive('^Scout #1 ');
  c4.activate = await press(cc().locator('button', { hasText: /^Activate unit$/ }));
  c4.active = await resSnap();
  c4.move = await moveTo(7.5, 10);
  c4.pickup = await press(objBtn('pickup'));
  c4.pending = { latest: (await bstate()).latest?.summary, group: (await P.locator('[role="group"][aria-label="Pending objective check"]').count()) > 0, reserve: await resSnap() };
});
L.observe(`Load ${JSON.stringify(c4.load)}. Idle reserve ${JSON.stringify(c4.idle)}. Activate ${c4.activate}; reserve ${JSON.stringify(c4.active)}. Move ${JSON.stringify(c4.move)}. pickup ${c4.pickup}; pending ${JSON.stringify(c4.pending)}.`);

out.c1 = c1; out.c2 = c2; out.c3 = c3; out.c4 = c4;
out.diagnostics = L.active.errors;
out.interactions = L.active.interactions.map(x => ({ n: x.number, error: x.error ?? null }));
return out;
