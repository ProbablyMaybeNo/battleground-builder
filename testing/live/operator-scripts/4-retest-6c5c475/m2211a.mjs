if (L.active) return { aborted: 'mission active: ' + L.active.id };
const out = {};
const ev = async () => { const s = await bstate(); return { latest: s.latest?.summary, details: s.latest?.details, msgs: s.messages, unit: s.unitHint }; };
const prev = () => P.evaluate(() => { const sel = document.querySelector('section[aria-label="Combat controls"] select[aria-label="Movement mode"]'); const box = sel?.closest('details'); return { preview: box?.querySelector('[aria-label="Movement preview"]')?.textContent ?? null, commit: box ? [...box.querySelectorAll('button')].filter(b => /^Commit /.test(b.textContent.trim())).map(b => b.textContent.trim() + ':' + (b.disabled ? 'disabled' : 'enabled')) : null, modes: sel ? [...sel.options].map(o => o.textContent) : null }; });
L.startMission('M22-11');
await L.step('Recorded setup: open the Battle panel and load the Summed roll-over reference battle with automation unticked', 'The reference battle is live with Cyan to act', async () => { await h.ensurePanel('Battle panel'); await P.waitForTimeout(600); out.load = await loadRef('Summed roll-over'); out.units = (await bstate()).active?.options; });
L.observe(`Load ${JSON.stringify(out.load)}; units ${JSON.stringify(out.units)}.`);
if (out.load.brand !== 'LIVE BATTLE') return { stop: 'not live', out };
await L.step('Recorded setup: Scout #1 / Cyan standard move: destination 14 / 4 / 0, Preview move, Commit move', 'Scout #1 stands 2 inches from Amber Scout #4 (16, 4)', async () => { out.actor = await pickText(cc(), 'Active unit', 'Scout #1 / Cyan'); out.move = await moveTo(14, 4); });
L.observe(`Actor ${out.actor}; move ${JSON.stringify(out.move)}.`);
await L.step('Scout #1: Movement destination 16 / 4 / 0 (the base of Amber Scout #4), then "Advanced and forced movement" mode "Flight"; read the Movement preview and the Commit button', 'The Flight preview refuses the occupied destination with a reason', async () => {
  await openSummaryIn(cc(), 'Movement');
  for (const [l, v] of [['Destination X', 16], ['Destination Y', 4], ['Destination Z', 0]]) await setValue(cc().locator(`input[aria-label="${l}"]`), v);
  await openSummaryIn(cc(), 'Advanced and forced movement');
  out.mode = await pickText(cc(), 'Movement mode', 'Flight');
  await P.waitForTimeout(400); out.occ = await prev();
});
L.observe(`Mode ${out.mode}; preview at 16,4: ${JSON.stringify(out.occ)}.`);
await L.step('Control: change the Movement destination to free ground 14 / 6 / 0 with mode "Flight"; read the preview', 'The Flight preview to free ground is legal', async () => {
  await openSummaryIn(cc(), 'Movement');
  for (const [l, v] of [['Destination X', 14], ['Destination Y', 6], ['Destination Z', 0]]) await setValue(cc().locator(`input[aria-label="${l}"]`), v);
  await openSummaryIn(cc(), 'Advanced and forced movement'); await P.waitForTimeout(400); out.free = await prev();
});
L.observe(`Preview at 14,6: ${JSON.stringify(out.free)}.`);
out.errors = L.active.errors;
return out;
