if (L.active) return { aborted: 'mission active: ' + L.active.id };
const out = {};
const visibleButton = async (re) => { const b = P.locator('button', { hasText: re }); for (let i = 0; i < await b.count(); i++) if (await b.nth(i).isVisible()) return b.nth(i); return null; };
const endTurn = async () => { const b = cbtn('End turn'); if ((await b.count()) === 1 && await b.isEnabled()) { await L.click(b); await actWait(); return true; } return false; };
const snap = async () => { const s = await bstate(); return { brand: s.brand, header: s.header, live: s.liveStatus, outcome: s.outcome, scores: s.scores, latest: s.latest?.summary, msgs: s.messages, endTurn: s.buttons?.['End turn'] }; };
const pre = await bstate();
if (pre.brand !== 'LIVE BATTLE') return { aborted: 'expected the live battle from M22-03', brand: pre.brand };
L.startMission('M22-07');
await L.step('Recorded setup: press "Back to board editor" to leave the M22-03 battle, open the Battle panel and press "Resume current setup"', 'The 8/8 QA Retest Battle setup is active again', async () => {
  const back = await visibleButton(/^Back to board editor$/); if (back) { await L.click(back); await P.waitForTimeout(1000); }
  await h.ensurePanel('Battle panel'); await P.waitForTimeout(800);
  const r = await visibleButton(/^Resume current setup$/); if (r) { await L.click(r); await P.waitForTimeout(1300); }
  out.resumed = await P.evaluate(() => ({ brand: document.querySelector('header small')?.textContent, nav: [...document.querySelectorAll('nav[aria-label="Battle setup views"] button')].map(b => b.textContent.trim()) }));
});
L.observe(`After leaving and resuming: ${JSON.stringify(out.resumed)}.`);
if (out.resumed.brand !== 'BATTLE SETUP') return { stop: 'not resumed', out };
await L.step('Recorded setup: open "Rules & play"', 'The rules form is shown', async () => { await L.click(bp().locator('nav[aria-label="Battle setup views"] button', { hasText: /Rules & play/ })); await P.waitForTimeout(600); });
out.fields = await cs().evaluate(s => ['Turn structure', 'Round limit', 'Objective', 'Points to win', 'Seed'].map(l => { const e = s.querySelector(`[aria-label="${l}"]`); return l + '=' + (e ? (e.tagName === 'SELECT' ? e.selectedOptions[0]?.textContent : e.value) : 'MISSING'); }));
L.observe(`Rules form fields: ${JSON.stringify(out.fields)}.`);
if (out.fields.some(f => /MISSING/.test(f) && !/Objective|Points to win/.test(f))) return { stop: 'fields missing', out };
await L.step('Set Turn structure "Whole team", Round limit 2, Objective "No objective selected", Seed 7, then press "Start battle"', 'A whole-team battle is live with Round limit 2', async () => {
  await cs().locator('select[aria-label="Turn structure"]').selectOption('team'); await P.waitForTimeout(200);
  await setValue(cs().locator('input[aria-label="Round limit"]'), 2);
  const chk = cs().locator('summary', { hasText: /^Checks and objective$/ }); if ((await chk.count()) === 1 && !(await chk.evaluate(e => e.parentElement.open))) { await L.click(chk); await P.waitForTimeout(300); }
  const obj = cs().locator('select[aria-label="Objective"]'); if ((await obj.count()) === 1 && (await obj.inputValue()) !== '') { await obj.selectOption(''); await P.waitForTimeout(200); }
  await setValue(cs().locator('input[aria-label="Seed"]'), 7);
  out.rules = await cs().evaluate(s => Object.fromEntries(['Turn structure', 'Round limit', 'Objective', 'Points to win', 'Seed'].map(l => { const e = s.querySelector(`[aria-label="${l}"]`); return [l, e?.tagName === 'SELECT' ? e.selectedOptions[0]?.textContent : e?.value]; })));
  await L.click(cs().locator('button', { hasText: /^Start battle$/ })); await P.waitForTimeout(1800);
  out.started = await snap();
});
L.observe(`Rules at Start: ${JSON.stringify(out.rules)}. After Start battle: ${JSON.stringify(out.started)}.`);
if (out.started.brand !== 'LIVE BATTLE') return { stop: 'battle did not start', out };
out.turns = [];
for (let i = 1; i <= 8; i++) {
  const s0 = await snap();
  if (s0.outcome || s0.endTurn !== 'enabled') { out.stoppedBecause = { outcome: s0.outcome, endTurn: s0.endTurn }; break; }
  await L.step(`Press "End turn" (press ${i})`, 'The turn passes; the battle finishes once round 2 is complete', async () => { await endTurn(); });
  const s1 = await snap();
  out.turns.push({ i, header: s1.header, live: s1.live, outcome: s1.outcome, latest: s1.latest });
  L.observe(`After End turn ${i}: header "${s1.header}", live status ${JSON.stringify(s1.live)}, outcome ${JSON.stringify(s1.outcome)}, latest event ${JSON.stringify(s1.latest)}, End turn ${s1.endTurn}.`);
  if (s1.outcome || /ROUND [4-9]/.test(s1.header || '')) break;
}
out.final = await snap();
out.errors = L.active.errors;
return out;
