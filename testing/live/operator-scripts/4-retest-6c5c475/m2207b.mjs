if (!L.active || L.active.id !== 'M22-07') return { aborted: 'M22-07 not active' };
const out = {};
const visibleButton = async (re) => { const b = P.locator('button', { hasText: re }); for (let i = 0; i < await b.count(); i++) if (await b.nth(i).isVisible()) return b.nth(i); return null; };
const endTurn = async () => { const b = cbtn('End turn'); if ((await b.count()) === 1 && await b.isEnabled()) { await L.click(b); await actWait(); return true; } return false; };
const snap = async () => { const s = await bstate(); return { brand: s.brand, header: s.header, live: s.liveStatus, outcome: s.outcome, scores: s.scores, latest: s.latest?.summary, details: s.latest?.details, msgs: s.messages, active: s.active?.label }; };
await L.step('Recorded setup: press "Back to board editor", open the Battle panel, press "Resume current setup" and open "Rules & play"', 'The setup is active on the rules view', async () => {
  const back = await visibleButton(/^Back to board editor$/); if (back) { await L.click(back); await P.waitForTimeout(1000); }
  await h.ensurePanel('Battle panel'); await P.waitForTimeout(800);
  const r = await visibleButton(/^Resume current setup$/); if (r) { await L.click(r); await P.waitForTimeout(1300); }
  const t = bp().locator('nav[aria-label="Battle setup views"] button', { hasText: /Rules & play/ }); if (await t.count() === 1) { await L.click(t); await P.waitForTimeout(600); }
  out.brand = await P.evaluate(() => document.querySelector('header small')?.textContent);
});
out.inputs = await cs().evaluate(s => [...s.querySelectorAll('input, select')].map(e => e.getAttribute('aria-label')).filter(Boolean));
out.objOptions = await cs().locator('select[aria-label="Objective"] option').evaluateAll(o => o.map(x => ({ v: x.value, t: x.textContent })));
L.observe(`Brand "${out.brand}". Rules inputs ${JSON.stringify(out.inputs)}; Objective options ${JSON.stringify(out.objOptions)}.`);
const interaction = out.inputs.find(l => /^Interaction/.test(l));
const uplink = out.objOptions.find(o => /Uplink/.test(o.t));
if (out.brand !== 'BATTLE SETUP' || !interaction || !uplink) return { stop: 'setup/locators', out };
await L.step(`Set Round limit 2, ${interaction} 3, Objective "${uplink.t}", Points to win 1, Seed 7, then press "Start battle"`, 'A whole-team battle is live with the Uplink objective and Points to win 1', async () => {
  await cs().locator('select[aria-label="Turn structure"]').selectOption('team'); await P.waitForTimeout(200);
  await setValue(cs().locator('input[aria-label="Round limit"]'), 2);
  await setValue(cs().locator(`input[aria-label="${interaction}"]`), 3);
  const chk = cs().locator('summary', { hasText: /^Checks and objective$/ }); if ((await chk.count()) === 1 && !(await chk.evaluate(e => e.parentElement.open))) { await L.click(chk); await P.waitForTimeout(300); }
  await cs().locator('select[aria-label="Objective"]').selectOption(uplink.v); await P.waitForTimeout(200);
  await setValue(cs().locator('input[aria-label="Points to win"]'), 1);
  await setValue(cs().locator('input[aria-label="Seed"]'), 7);
  out.rules = await cs().evaluate((s, il) => Object.fromEntries(['Turn structure', 'Round limit', il, 'Objective', 'Points to win', 'Seed'].map(l => { const e = s.querySelector(`[aria-label="${l}"]`); return [l, e?.tagName === 'SELECT' ? e.selectedOptions[0]?.textContent : e?.value]; })), interaction);
  await L.click(cs().locator('button', { hasText: /^Start battle$/ })); await P.waitForTimeout(1800);
  out.started = await snap();
});
L.observe(`Rules at Start: ${JSON.stringify(out.rules)}. After Start: ${JSON.stringify(out.started)}.`);
if (out.started.brand !== 'LIVE BATTLE') return { stop: 'not started', out };
if (/Bravo/.test(out.started.live?.[0] || '')) {
  await L.step('Team Bravo acts first: press "End turn" so Team Alpha is active', 'Team Alpha becomes the active team', async () => { await endTurn(); });
  out.afterBravo = await snap(); L.observe(`After End turn: ${JSON.stringify(out.afterBravo.live)}, header "${out.afterBravo.header}".`);
}
const openTerrain = async () => { const s = cc().locator('summary', { hasText: /^Terrain and objective$/ }); if ((await s.count()) === 1 && !(await s.evaluate(e => e.parentElement.open))) { await L.click(s); await P.waitForTimeout(250); } };
out.activeOpts = (await bstate()).active?.options;
await L.step('Choose Active unit "Alpha Leader" and press "Capture"', 'Team Alpha scores 1 point and, with Points to win 1, the battle ends with Team Alpha winning', async () => {
  await selectActive('^Alpha Leader'); await openTerrain();
  const cap = cbtn('Capture'); out.capture = { count: await cap.count(), enabled: (await cap.count()) === 1 ? await cap.isEnabled() : null };
  if (out.capture.enabled) { await L.click(cap); await actWait(); }
  out.captured = await snap();
});
L.observe(`Capture button ${JSON.stringify(out.capture)}. After Capture: ${JSON.stringify(out.captured)}.`);
out.errors = L.active.errors;
return out;
