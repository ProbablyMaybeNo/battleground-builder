if (!L.active || L.active.id !== 'M22-09') return { aborted: 'M22-09 not active' };
const out = {};
const visibleButton = async (re) => { const b = P.locator('button', { hasText: re }); for (let i = 0; i < await b.count(); i++) if (await b.nth(i).isVisible()) return b.nth(i); return null; };
const keys = () => P.evaluate(() => { const m = JSON.parse(localStorage.getItem('nexus.manual-mechanics.v1') || 'null'); return { name: m?.system?.name ?? null, savedFor: localStorage.getItem('nexus.manual-mechanics.setup') }; });
await L.step('Return to setup A: load the Summed roll-over reference battle, "Back to board editor", "Resume current setup", open "Rules & play" and "Author actions, effects and advanced rules"; read the Package name; press Cancel', 'Setup A still shows its saved package "QA Retest system A"', async () => {
  out.load = await loadRef('Summed roll-over');
  const back = await visibleButton(/^Back to board editor$/); if (back) { await L.click(back); await P.waitForTimeout(1000); }
  await h.ensurePanel('Battle panel'); await P.waitForTimeout(800);
  const r = await visibleButton(/^Resume current setup$/); if (r) { await L.click(r); await P.waitForTimeout(1300); }
  await press(bp().locator('nav[aria-label="Battle setup views"] button', { hasText: /Rules & play/ }));
  out.stats = await cs().locator('select[aria-label="Health stat"] option').evaluateAll(o => o.map(x => x.value));
  await press(cs().locator('button', { hasText: /Author actions, effects and advanced rules/ }));
  out.pkg = await dlg().locator('input[aria-label="Package name"], textarea[aria-label="Package name"]').inputValue().catch(() => null);
  out.cancel = await press(dlg().locator('button', { hasText: /^Cancel$/ }));
  out.keys = await keys();
});
L.observe(`Reference load ${out.load?.load} (${out.load?.brand}); setup A Health stat options ${JSON.stringify(out.stats)}; Package name "${out.pkg}"; Cancel ${out.cancel}; stored ${JSON.stringify(out.keys)}.`);
await L.step('Recorded clean-up: "Back to board editor", Board panel > "Board files" > "Load browser save"', 'The 36 × 36 named save is back in the editor', async () => {
  const back = await visibleButton(/^Back to board editor$/); if (back) { await L.click(back); await P.waitForTimeout(1000); }
  out.draftAfterLeave = await P.evaluate(() => { const b = JSON.parse(localStorage.getItem('nexus.board.draft.v1')); return b.name + ' ' + b.width + 'x' + b.depth; });
  await h.ensurePanel('Board panel'); await P.waitForTimeout(500); await openSummaryIn(bp(), 'Board files');
  out.restore = await press(bp().locator('button', { hasText: /^Load browser save$/ })); await P.waitForTimeout(800);
  out.draft = await P.evaluate(() => { const b = JSON.parse(localStorage.getItem('nexus.board.draft.v1')); return b.name + ' ' + b.width + 'x' + b.depth + ' s' + b.structures.length; });
  await h.ensurePanelClosed('Board panel');
});
L.observe(`After leaving setup A the editor draft was "${out.draftAfterLeave}" (the reference board again — the resume-setup board switch observed above, reproduced a second time). Load browser save ${out.restore}: "${out.draft}".`);
out.errors = L.active.errors;
return out;
