if (L.active) return { aborted: 'mission active: ' + L.active.id };
const out = {};
const visibleButton = async (re) => { const b = P.locator('button', { hasText: re }); for (let i = 0; i < await b.count(); i++) if (await b.nth(i).isVisible()) return b.nth(i); return null; };
L.startMission('M22-06');
await L.step('Recorded setup: "Back to board editor", open the Battle panel, "Resume current setup", then open "Rules & play"', 'The QA Retest Battle setup is on the rules view', async () => {
  const back = await visibleButton(/^Back to board editor$/); if (back) { await L.click(back); await P.waitForTimeout(1000); }
  await h.ensurePanel('Battle panel'); await P.waitForTimeout(800);
  const r = await visibleButton(/^Resume current setup$/); if (r) { await L.click(r); await P.waitForTimeout(1300); }
  const t = bp().locator('nav[aria-label="Battle setup views"] button', { hasText: /Rules & play/ }); if (await t.count() === 1) { await L.click(t); await P.waitForTimeout(600); }
  out.brand = await P.evaluate(() => document.querySelector('header small')?.textContent);
});
const rs = cs().locator('section[aria-label="Reaction settings"]');
out.rs = { count: await rs.count(), line: (await rs.count()) ? (await rs.locator('.property-line').first().textContent()).trim() : null, configure: await rs.locator('button', { hasText: /^Configure reactions$/ }).count() };
L.observe(`Brand "${out.brand}". Reaction settings section ${JSON.stringify(out.rs)}.`);
return out;
