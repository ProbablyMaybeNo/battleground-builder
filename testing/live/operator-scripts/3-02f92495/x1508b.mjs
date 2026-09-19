// M15-08A continuation 2 (after h1508.mjs helpers): Start battle refused QA Ranger Copy (1.4-inch base) at
// 10.5,12.5 (wall clearance). Bravo Leader (1-inch base) takes the doorway spot; the Copy moves to 10.5,22.5.
let r = await L.step('Deploy view: select QA Ranger Copy and press "Return to reserve"; select Bravo Leader, Arm placement and click 10,12; select QA Ranger Copy, Arm placement and click 10,22; then Rules & play: Whole team, no Objective, Seed 7, Start battle', 'Bravo Leader (1-inch base) stands by the doorway, the Copy is clear of walls, and the battle starts LIVE', async () => {
  await L.click(bp().locator('nav[aria-label="Battle setup views"] button', { hasText: /^Deploy/ })); await P.waitForTimeout(500);
  const copy = await rowIdx(/QA Ranger Copy/), leader = await rowIdx(/Bravo Leader/);
  await L.click(rosterRow(copy)); await P.waitForTimeout(250);
  await L.click(bp().locator('section[aria-label="Selected unit"] button', { hasText: /Return to reserve/ })); await P.waitForTimeout(300);
  await L.click(rosterRow(leader)); await P.waitForTimeout(250);
  await L.click(bp().locator('section[aria-label="Selected unit"] button', { hasText: /Arm placement/ })); await P.waitForTimeout(250); await clickAt(10, 12);
  await L.click(rosterRow(copy)); await P.waitForTimeout(250);
  await L.click(bp().locator('section[aria-label="Selected unit"] button', { hasText: /Arm placement/ })); await P.waitForTimeout(250); await clickAt(10, 22);
  out.rows = { leader: await rowText(leader), copy: await rowText(copy) };
  out.readiness = await bp().evaluate(a => a.querySelector('details[aria-label="Deployment readiness"] summary')?.textContent ?? null);
  if (!/Placed · 10\.5, 12\.5/.test(out.rows.leader) || !/Placed · 10\.5, 22\.5/.test(out.rows.copy)) return;
  await L.click(bp().locator('nav[aria-label="Battle setup views"] button', { hasText: /Rules & play/ })); await P.waitForTimeout(500);
  await cs().locator('select[aria-label="Turn structure"]').selectOption('team'); await P.waitForTimeout(200);
  const chk = cs().locator('summary', { hasText: /^Checks and objective$/ });
  if ((await chk.count()) === 1 && !(await chk.evaluate(e => e.parentElement.open))) { await L.click(chk); await P.waitForTimeout(300); }
  const obj = cs().locator('select[aria-label="Objective"]');
  if (await obj.isVisible() && (await obj.inputValue()) !== '') { await obj.selectOption(''); await P.waitForTimeout(150); }
  out.objective = await obj.evaluate(e => e.selectedOptions[0]?.textContent);
  await setValue(cs().locator('input[aria-label="Seed"]'), 7);
  await L.click(cs().locator('button', { hasText: /^Start battle$/ })); await P.waitForTimeout(1800);
  const s = await bstate(); out.start = [s.brand, s.header, ...(s.liveStatus || [])].join(' / ');
  out.startMsgs = await P.evaluate(() => [...document.querySelectorAll('section[aria-label="Battle start"] [role="alert"], section[aria-label="Battle start"] [role="status"]')].map(p => p.textContent));
  out.terrainOptions = await P.evaluate(() => [...(document.querySelector('section[aria-label="Combat controls"] select[aria-label="Terrain"]')?.options ?? [])].map(o => o.value.slice(0, 8)));
});
L.observe(`Rows ${JSON.stringify(out.rows)}; readiness "${out.readiness}"; objective "${out.objective}"; start "${out.start}" ${JSON.stringify(out.startMsgs)}.`);
if ((await bstate()).brand !== 'LIVE BATTLE') return { stop: 'no battle', out };
if (/Bravo/.test((await bstate()).liveStatus?.[0] || '')) return { stop: 'Team Bravo acts first; plan assumes QA first', out };
const missing = Object.entries(ID).filter(([, v]) => !out.terrainOptions.includes(v.slice(0, 8))).map(([k]) => k);
if (missing.length) return { stop: 'terrain ids missing', missing };

const R1 = [];
r = await L.step('Round 1, QA Squad Team. QA Ranger #5: Hack the Point of interest (not a terminal), Hack the Terminal at 13,31, Damage terrain on the Point of interest at 15,31. QA Ranger #7: Damage terrain on Building 03 (far), Interact with the far Terminal at 30,24, Capture (no Objective chosen). End turn. Team Bravo: Bravo Leader Interacts with Building 01\'s east Doorway: open, then close. End turn', 'Illegal attempts are refused with messages; the hack resolves a check; the POI takes damage; Capture scores or explains; the door opens and closes', async () => {
  R1.push(await act('^QA Ranger #5 ', ID.poi, 'Hack'));
  R1.push(await act('^QA Ranger #5 ', ID.terminal, 'Hack'));
  R1.push(await act('^QA Ranger #5 ', ID.poi, 'Damage terrain'));
  R1.push(await act('^QA Ranger #7 ', ID.far, 'Damage terrain'));
  R1.push(await act('^QA Ranger #7 ', ID.farTerminal, 'Interact'));
  R1.push(await act('^QA Ranger #7 ', null, 'Capture'));
  R1.push({ end: await endTurn() });
  R1.push(await act('^Bravo Leader #1 ', ID.door, 'Interact', 'open'));
  R1.push(await act('^Bravo Leader #1 ', ID.door, 'Interact', 'close'));
  R1.push({ end: await endTurn() });
});
L.observe(R1.map(x => x.end ? 'End turn -> ' + x.end : brief(x)).join(' || '));

const R2 = [];
r = await L.step('Round 2, QA Squad Team. QA Ranger #5: Damage terrain on the destroyed Point of interest, then Hack the Terminal again. End turn. Team Bravo: Bravo Leader Interacts with the Doorway: lock, open (while locked), unlock. End turn', 'Damaging destroyed terrain is refused; a used terminal is refused (or a failed hack is retried); lock and unlock apply and a locked door refuses to open', async () => {
  R2.push(await act('^QA Ranger #5 ', ID.poi, 'Damage terrain'));
  R2.push(await act('^QA Ranger #5 ', ID.terminal, 'Hack'));
  R2.push({ end: await endTurn() });
  R2.push(await act('^Bravo Leader #1 ', ID.door, 'Interact', 'lock'));
  R2.push(await act('^Bravo Leader #1 ', ID.door, 'Interact', 'open'));
  R2.push(await act('^Bravo Leader #1 ', ID.door, 'Interact', 'unlock'));
  R2.push({ end: await endTurn() });
});
L.observe(R2.map(x => x.end ? 'End turn -> ' + x.end : brief(x)).join(' || '));

const R3 = [];
r = await L.step('Round 3: End turn (QA). Team Bravo: Bravo Leader Interacts with the Doorway: open. Save and read the saved door, terminal and Point of interest states', 'The unlocked door opens, and the saved battle holds the terrain states', async () => {
  R3.push({ end: await endTurn() });
  R3.push(await act('^Bravo Leader #1 ', ID.door, 'Interact', 'open'));
  const save = cc().locator('button', { hasText: /^Save$/ }); if (await save.isEnabled()) { await L.click(save); await P.waitForTimeout(500); }
  out.saved = await P.evaluate((ids) => { const r = JSON.parse(localStorage.getItem('nexus.battle.runtime.v1') || 'null'); const st = r?.setup?.spatial?.states ?? {}; return { door: st[ids.door] ?? null, terminal: st[ids.terminal] ?? null, poi: st[ids.poi] ?? null, round: r?.round, scores: r?.scores }; }, ID);
});
L.observe(R3.map(x => x.end ? 'End turn -> ' + x.end : brief(x)).join(' || ') + ` Saved states ${JSON.stringify(out.saved)}.`);

out.R1 = R1; out.R2 = R2; out.R3 = R3;
out.errors = L.active.errors.map(e => e.kind + ': ' + e.detail.slice(0, 200));
out.interactions = L.active.interactions.map(x => x.number + ':' + (x.error ? x.error.slice(0, 150) : 'ok'));
return out;
