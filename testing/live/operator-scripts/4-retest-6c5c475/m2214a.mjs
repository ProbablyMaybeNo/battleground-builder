if (L.active) return { aborted: 'mission active: ' + L.active.id };
const fs = await import('node:fs');
const out = {};
const EP = () => P.locator('details.simulation-runs').filter({ has: P.locator('summary', { hasText: /^Controlled experiments$/ }) });
const SB = () => P.locator('section[aria-label="Simulation batches"]');
const files = () => fs.readdirSync(L.directory).filter(f => /\.(json|csv)$/.test(f) && !/^report\.json$/.test(f));
const sizes = (list) => list.map(f => ({ f, mb: +(fs.statSync(L.directory + '/' + f).size / 1e6).toFixed(2), bytes: fs.statSync(L.directory + '/' + f).size }));
const closeDialog = async (label) => { const d = P.locator(`dialog[aria-label="${label}"]`); if (!(await d.count())) return 'absent'; const c = d.locator('button', { hasText: /^(Close|Cancel)$/ }).first(); if ((await c.count()) && await c.isVisible()) { await L.click(c); await P.waitForTimeout(600); return 'closed'; } const x = d.locator('button[aria-label^="Close"]').first(); if ((await x.count()) && await x.isVisible()) { await L.click(x); await P.waitForTimeout(600); return 'closed via icon'; } await P.keyboard.press('Escape'); await P.waitForTimeout(600); return 'escape'; };
out.before = files();
L.startMission('M22-14');
await L.step('Close the Battle replay and Experiment results dialogs', 'The Controlled experiments panel is reachable again', async () => {
  out.c1 = await closeDialog('Battle replay'); out.c2 = await closeDialog('Experiment results');
  out.dialogs = await P.evaluate(() => [...document.querySelectorAll('dialog')].map(d => d.getAttribute('aria-label')));
});
L.observe(`Closed replay ${out.c1}, results ${out.c2}; dialogs now ${JSON.stringify(out.dialogs)}.`);
await L.step('Press "Export reproducible experiment" for "QA Retest D13" (12 seeds, both sides run) and read the downloaded file size', 'The exported archive is at most 50 MB', async () => {
  out.export = await press(EP().locator('button', { hasText: /^Export reproducible experiment$/ }));
  for (let i = 0; i < 40; i++) { await P.waitForTimeout(1000); if (files().length > out.before.length) break; }
  await P.waitForTimeout(1500);
  out.newFiles = sizes(files().filter(f => !out.before.includes(f)));
  out.status = await P.evaluate(() => { const d = [...document.querySelectorAll('details.simulation-runs')].find(x => x.querySelector('summary')?.textContent === 'Controlled experiments'); return d?.querySelector('section.milestone-play > p[role="status"]')?.textContent?.trim() ?? null; });
});
L.observe(`Export ${out.export}; new download(s) ${JSON.stringify(out.newFiles)}; status "${out.status}".`);
const arch = out.newFiles.find(f => /experiment/i.test(f.f)) ?? out.newFiles[0];
out.archive = arch;
await L.step('Press "Export batch records" for the selected batch and read the downloaded file size', 'A batch export is produced for the second-origin import check', async () => {
  const before2 = files();
  out.exportBatch = await press(SB().locator('button', { hasText: /^Export batch records$/ }));
  for (let i = 0; i < 40; i++) { await P.waitForTimeout(1000); if (files().length > before2.length) break; }
  await P.waitForTimeout(1000);
  out.batchFiles = sizes(files().filter(f => !before2.includes(f)));
});
L.observe(`Export batch records ${out.exportBatch}; new download(s) ${JSON.stringify(out.batchFiles)}.`);
out.errors = L.active.errors;
return out;
