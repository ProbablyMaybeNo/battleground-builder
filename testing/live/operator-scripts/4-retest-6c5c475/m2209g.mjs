if (!L.active || L.active.id !== 'M22-09') return { aborted: 'M22-09 not active' };
const out = {};
const visibleButton = async (re) => { const b = P.locator('button', { hasText: re }); for (let i = 0; i < await b.count(); i++) if (await b.nth(i).isVisible()) return b.nth(i); return null; };
const keys = () => P.evaluate(() => { const m = JSON.parse(localStorage.getItem('nexus.manual-mechanics.v1') || 'null'); return { name: m?.system?.name ?? null, savedFor: localStorage.getItem('nexus.manual-mechanics.setup') }; });
const pkgName = () => dlg().locator('input[aria-label="Package name"], textarea[aria-label="Package name"]');
const resumeToAuthor = async () => {
  await h.ensurePanel('Battle panel'); await P.waitForTimeout(800);
  const r = await visibleButton(/^Resume current setup$/); if (r) { await L.click(r); await P.waitForTimeout(1300); }
  await press(bp().locator('nav[aria-label="Battle setup views"] button', { hasText: /Rules & play/ }));
  return await press(cs().locator('button', { hasText: /Author actions, effects and advanced rules/ }));
};
await L.step('Check 3, literal path: "Resume current setup" (the reference setup instance loaded in interaction 12), open the authoring dialog, rename the package "QA Retest system A2" and press "Save system"', 'The system is saved for this setup instance', async () => {
  out.open1 = await resumeToAuthor();
  out.before = await pkgName().inputValue().catch(() => null);
  if ((await pkgName().count()) === 1 && await pkgName().isVisible()) await setValue(pkgName(), 'QA Retest system A2');
  out.save = await press(dlg().locator('button', { hasText: /^Save system$/ })); await P.waitForTimeout(500);
  out.keys1 = await keys();
});
L.observe(`Authoring opened ${out.open1}; package before "${out.before}"; Save system ${out.save}; stored ${JSON.stringify(out.keys1)}.`);
await L.step('Leave with "Back to board editor", then "Resume current setup" again and open the authoring dialog; read the Package name; Cancel', 'The same setup still uses "QA Retest system A2"', async () => {
  const back = await visibleButton(/^Back to board editor$/); if (back) { await L.click(back); await P.waitForTimeout(1000); }
  out.left = await P.evaluate(() => document.querySelector('header small')?.textContent);
  out.open2 = await resumeToAuthor();
  out.after = await pkgName().inputValue().catch(() => null);
  out.cancel = await press(dlg().locator('button', { hasText: /^Cancel$/ }));
  out.keys2 = await keys();
});
L.observe(`Left to "${out.left}"; resumed and opened ${out.open2}; Package name now "${out.after}"; Cancel ${out.cancel}; stored ${JSON.stringify(out.keys2)}.`);
await L.step('Recorded clean-up: "Back to board editor", Board panel > "Board files" > "Load browser save"', 'The 36 × 36 named save is back in the editor', async () => {
  const back = await visibleButton(/^Back to board editor$/); if (back) { await L.click(back); await P.waitForTimeout(1000); }
  out.draftAfterLeave = await P.evaluate(() => { const b = JSON.parse(localStorage.getItem('nexus.board.draft.v1')); return b.name + ' ' + b.width + 'x' + b.depth; });
  await h.ensurePanel('Board panel'); await P.waitForTimeout(500); await openSummaryIn(bp(), 'Board files');
  out.restore = await press(bp().locator('button', { hasText: /^Load browser save$/ })); await P.waitForTimeout(800);
  out.draft = await P.evaluate(() => { const b = JSON.parse(localStorage.getItem('nexus.board.draft.v1')); return b.name + ' ' + b.width + 'x' + b.depth + ' s' + b.structures.length; });
  await h.ensurePanelClosed('Board panel');
});
L.observe(`Editor draft after leaving: "${out.draftAfterLeave}" (the reference board, third reproduction of the resume-setup board switch). Load browser save ${out.restore}: "${out.draft}".`);
out.errors = L.active.errors;
return out;
