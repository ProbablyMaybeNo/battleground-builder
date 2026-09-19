if (!L.active || L.active.id !== 'M17-01') return { aborted: 'M17-01 not active' };
const out = {};
const roster = () => bp().evaluate(a => [...a.querySelectorAll('.deployment-roster button')].map(b => b.textContent.trim().replace(/\s+/g, ' ')));
const r = await L.step('Deploy view: select the unplaced Scout (#2), Arm placement and click the middle of the board; confirm it placed; then Rules & play: Whole team, Seed 7, Start battle; End turn once', 'All four scouts are placed and a UI-started battle is live', async () => {
  await L.click(bp().locator('nav[aria-label="Battle setup views"] button', { hasText: /^Deploy/ })); await P.waitForTimeout(500);
  out.before = await roster();
  const idx = out.before.findIndex(t => !/Placed/.test(t));
  if (idx >= 0) {
    await L.click(bp().locator('.deployment-roster button').nth(idx)); await P.waitForTimeout(250);
    out.arm = await press(bp().locator('section[aria-label="Selected unit"] button', { hasText: /Arm placement/ }));
    const c = await P.evaluate(() => { const r = document.querySelector('canvas').getBoundingClientRect(); return { x: r.left + r.width * 0.62, y: r.top + r.height * 0.5 }; });
    await P.mouse.move(c.x, c.y, { steps: 10 }); await P.waitForTimeout(300); await P.mouse.down(); await P.waitForTimeout(60); await P.mouse.up(); await P.waitForTimeout(800);
  }
  out.after = await roster(); out.nav = await bp().evaluate(a => [...a.querySelectorAll('nav[aria-label="Battle setup views"] button')].map(b => b.textContent.trim()));
  if (out.after.some(t => !/Placed/.test(t))) return;
  await L.click(bp().locator('nav[aria-label="Battle setup views"] button', { hasText: /Rules & play/ })); await P.waitForTimeout(500);
  await cs().locator('select[aria-label="Turn structure"]').selectOption('team');
  await setValue(cs().locator('input[aria-label="Seed"]'), 7);
  out.start = await press(cs().locator('button', { hasText: /^Start battle$/ })); await P.waitForTimeout(1500);
  out.startMsgs = await P.evaluate(() => [...document.querySelectorAll('section[aria-label="Battle start"] [role="alert"], section[aria-label="Battle start"] [role="status"]')].map(p => p.textContent));
  const s = await bstate(); out.live = [s.brand, s.header, ...(s.liveStatus || [])].join(' / ');
  if (s.brand === 'LIVE BATTLE') out.end = await press(cc().locator('button', { hasText: /^End turn$/ }));
  const s2 = await bstate(); out.state = { live: [s2.header, ...(s2.liveStatus || [])].join(' / '), latest: s2.latest?.summary, scenario: await P.evaluate(() => document.querySelector('section[aria-label="Scenario, terrain and objectives"]')?.textContent?.replace(/\s+/g, ' ').slice(0, 140) ?? null) };
});
L.observe(`Roster before ${JSON.stringify(out.before)}; arm ${out.arm}; after ${JSON.stringify(out.after)}; views ${JSON.stringify(out.nav)}. Start ${out.start} ${JSON.stringify(out.startMsgs)} -> "${out.live}". End turn ${out.end} -> ${JSON.stringify(out.state)}.`);
return out;
