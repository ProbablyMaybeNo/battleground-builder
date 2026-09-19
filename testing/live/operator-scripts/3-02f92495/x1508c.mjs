// M15-08A continuation 3 (after h1508.mjs helpers): check 3 - capture with and without an Objective chosen.
const scen = () => P.evaluate(() => { const s = document.querySelector('section[aria-label="Scenario, terrain and objectives"]'); if (!s) return null; return { text: s.innerText.replace(/\s+/g, ' ').slice(0, 700), objectives: [...s.querySelectorAll('section[aria-label^="Objective "]')].map(o => ({ label: o.getAttribute('aria-label'), text: o.innerText.replace(/\s+/g, ' ').slice(0, 400), buttons: [...o.querySelectorAll('button')].map(b => b.textContent.trim() + ':' + (b.disabled ? 'disabled' : 'enabled') + (b.title ? ' [' + b.title + ']' : '')) })) }; });
let r = await L.step('No Objective chosen: select QA Ranger #7 and read the "Scenario, terrain and objectives" controls that the Capture refusal points to', 'The scenario controls offer a way to choose or act on an objective', async () => {
  await selectActive('^QA Ranger #7 ');
  out.scenNone = await scen();
  out.turn = (await bstate()).liveStatus;
});
L.observe(`Turn ${JSON.stringify(out.turn)}. Scenario controls: ${JSON.stringify(out.scenNone)}.`);

r = await L.step('Back to board editor; in the Battle panel press "Resume current setup"; Rules & play: open "Checks and objective" and choose Objective "Objective", Seed 7, Start battle; QA Ranger #7 (1 inch from the Objective) presses Capture; then read the scenario controls and scores', 'With an Objective chosen, Capture scores or gives an actionable reason', async () => {
  await L.click(P.locator('button', { hasText: /^Back to board editor$/ }).first()); await P.waitForTimeout(900);
  await h.ensurePanel('Battle panel'); await P.waitForTimeout(800);
  const resume = bp().locator('button', { hasText: /^Resume current setup$/ });
  out.resumeCount = await resume.count();
  if (out.resumeCount !== 1 || !(await resume.isVisible())) { out.visibleButtons = await bp().evaluate(a => [...a.querySelectorAll('button')].filter(b => b.offsetParent !== null).map(b => b.textContent.trim()).slice(0, 30)); return; }
  await L.click(resume); await P.waitForTimeout(1200);
  out.rows = await bp().evaluate(a => [...a.querySelectorAll('.deployment-roster button')].map(b => b.textContent.trim().replace(/\s+/g, ' ')));
  await L.click(bp().locator('nav[aria-label="Battle setup views"] button', { hasText: /Rules & play/ })); await P.waitForTimeout(500);
  await cs().locator('select[aria-label="Turn structure"]').selectOption('team'); await P.waitForTimeout(200);
  const chk = cs().locator('summary', { hasText: /^Checks and objective$/ });
  if ((await chk.count()) === 1 && !(await chk.evaluate(e => e.parentElement.open))) { await L.click(chk); await P.waitForTimeout(300); }
  const obj = cs().locator('select[aria-label="Objective"]');
  await obj.selectOption(ID.objective); await P.waitForTimeout(200);
  out.objective = await obj.evaluate(e => e.selectedOptions[0]?.textContent);
  out.pointsToWin = await cs().evaluate(s => s.querySelector('[aria-label="Points to win"]')?.value ?? null);
  await setValue(cs().locator('input[aria-label="Seed"]'), 7);
  await L.click(cs().locator('button', { hasText: /^Start battle$/ })); await P.waitForTimeout(1800);
  const s = await bstate(); out.start = [s.brand, s.header, ...(s.liveStatus || [])].join(' / ');
  out.startMsgs = await P.evaluate(() => [...document.querySelectorAll('section[aria-label="Battle start"] [role="alert"], section[aria-label="Battle start"] [role="status"]')].map(p => p.textContent));
  if (s.brand !== 'LIVE BATTLE') return;
  if (/Bravo/.test(s.liveStatus?.[0] || '')) out.bravoFirst = await endTurn();
  out.cap1 = await act('^QA Ranger #7 ', null, 'Capture');
  out.scen1 = await scen();
  out.cap2 = await act('^QA Ranger #6 ', null, 'Capture');
  out.scores = (await bstate()).scores;
});
L.observe(`Resume current setup buttons ${out.resumeCount}${out.visibleButtons ? ' visible ' + JSON.stringify(out.visibleButtons) : ''}; rows ${JSON.stringify(out.rows)}; objective "${out.objective}", points to win ${out.pointsToWin}; start "${out.start}" ${JSON.stringify(out.startMsgs)}${out.bravoFirst ? '; Bravo first, ended: ' + out.bravoFirst : ''}. ${out.cap1 ? brief(out.cap1) : ''}. Scenario after: ${JSON.stringify(out.scen1)}. Second capture: ${out.cap2 ? brief(out.cap2) : ''}. Scores ${JSON.stringify(out.scores)}.`);
out.errors = L.active.errors.map(e => e.kind + ': ' + e.detail.slice(0, 200));
out.interactions = L.active.interactions.map(x => x.number + ':' + (x.error ? x.error.slice(0, 150) : 'ok'));
return out;
