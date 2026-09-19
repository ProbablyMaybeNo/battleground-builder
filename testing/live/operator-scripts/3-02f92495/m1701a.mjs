// M17-01 part 1 - Portable saves: recorded setup (a UI-started live battle with a Phase 2 package).
if (L.active) return { aborted: 'mission active: ' + L.active.id };
const out = {};
const toRules = async () => {
  const back = P.locator('button', { hasText: /^Back to board editor$/ });
  for (let i = 0; i < await back.count(); i++) if (await back.nth(i).isVisible()) { await L.click(back.nth(i)); await P.waitForTimeout(900); break; }
  await h.ensurePanel('Battle panel'); await P.waitForTimeout(800);
  let how = 'existing';
  if (!(await bp().locator('nav[aria-label="Battle setup views"]').count())) {
    const resume = bp().locator('button', { hasText: /^Resume current setup$/ });
    if ((await resume.count()) === 1 && await resume.isVisible()) { await L.click(resume); await P.waitForTimeout(1200); how = 'resumed'; } else how = 'no resume';
  }
  const rp = bp().locator('nav[aria-label="Battle setup views"] button', { hasText: /Rules & play/ });
  if ((await rp.count()) === 1) { await L.click(rp); await P.waitForTimeout(500); }
  return how;
};
const pre = await bstate();
if (!['LIVE BATTLE', 'BATTLE SETUP', 'BOARD EDITOR'].includes(pre.brand)) return { aborted: 'precondition', pre: pre.brand };

L.startMission('M17-01');

const r = await L.step('Recorded setup: Back to board editor; "Resume current setup" in the Battle panel; Rules & play: Whole team, Seed 7; Start battle; then End turn once', 'A UI-started live battle (with its Phase 2 package) with a few events', async () => {
  out.how = await toRules();
  out.nav = await bp().evaluate(a => [...a.querySelectorAll('nav[aria-label="Battle setup views"] button')].map(b => b.textContent.trim()));
  await cs().locator('select[aria-label="Turn structure"]').selectOption('team').catch(() => {});
  const seed = cs().locator('input[aria-label="Seed"]'); if ((await seed.count()) === 1 && await seed.isVisible()) await setValue(seed, 7);
  out.start = await press(cs().locator('button', { hasText: /^Start battle$/ })); await P.waitForTimeout(1500);
  out.startMsgs = await P.evaluate(() => [...document.querySelectorAll('section[aria-label="Battle start"] [role="alert"], section[aria-label="Battle start"] [role="status"]')].map(p => p.textContent));
  const s = await bstate(); out.live = [s.brand, s.header, ...(s.liveStatus || [])].join(' / ');
  if (s.brand === 'LIVE BATTLE') out.end = await press(cc().locator('button', { hasText: /^End turn$/ }));
  const s2 = await bstate(); out.after = { live: [s2.header, ...(s2.liveStatus || [])].join(' / '), latest: s2.latest?.summary, scenario: await P.evaluate(() => document.querySelector('section[aria-label="Scenario, terrain and objectives"]')?.textContent?.replace(/\s+/g, ' ').slice(0, 120) ?? null) };
});
L.observe(`Setup ${out.how}; views ${JSON.stringify(out.nav)}. Start ${out.start} ${JSON.stringify(out.startMsgs)} -> "${out.live}". End turn ${out.end} -> ${JSON.stringify(out.after)}.`);
out.interactions = L.active.interactions.map(x => ({ n: x.number, error: x.error ?? null }));
return out;
