if (L.active) return { aborted: 'mission active: ' + L.active.id };
const out = {};
const visibleButton = async (re) => { const b = P.locator('button', { hasText: re }); for (let i = 0; i < await b.count(); i++) if (await b.nth(i).isVisible()) return b.nth(i); return null; };
const keys = () => P.evaluate(() => ({ saved: !!localStorage.getItem('nexus.manual-mechanics.v1'), savedFor: localStorage.getItem('nexus.manual-mechanics.setup'), setupId: JSON.parse(localStorage.getItem('nexus.battle.setup.v1') || 'null')?.id ?? null }));
out.keys0 = await keys();
L.startMission('M22-09');
await L.step('Recorded setup: load the Summed roll-over reference battle (automation unticked)', 'The reference battle is live', async () => { out.load = await loadRef('Summed roll-over'); });
L.observe(`Load: ${JSON.stringify(out.load)}. Saved-system keys before anything: ${JSON.stringify(out.keys0)}.`);
await L.step('Recorded setup (setup A): "Back to board editor", open the Battle panel, "Resume current setup", then "Rules & play"', 'The reference battle setup (setup A) is active on its rules view', async () => {
  const back = await visibleButton(/^Back to board editor$/); if (back) { await L.click(back); await P.waitForTimeout(1000); }
  await h.ensurePanel('Battle panel'); await P.waitForTimeout(800);
  const r = await visibleButton(/^Resume current setup$/); if (r) { await L.click(r); await P.waitForTimeout(1300); }
  await press(bp().locator('nav[aria-label="Battle setup views"] button', { hasText: /Rules & play/ }));
  out.setupA = await P.evaluate(() => ({ brand: document.querySelector('header small')?.textContent, nav: [...document.querySelectorAll('nav[aria-label="Battle setup views"] button')].map(b => b.textContent.trim()), stats: [...document.querySelectorAll('section[aria-label="Battle start"] select[aria-label="Health stat"] option')].map(o => o.value + '=' + o.textContent) }));
});
L.observe(`Setup A: ${JSON.stringify(out.setupA)}.`);
const author = cs().locator('button', { hasText: /Author actions, effects and advanced rules/ });
out.author = await h.probe(author);
if (!out.author.visible) return { stop: 'author button', out };
await L.step('Setup A: press "Author actions, effects and advanced rules"', 'The game-system authoring dialog opens', async () => { out.open = await press(author); });
out.dialog = await dlg().evaluate(d => ({ title: d.getAttribute('aria-label'), text: d.innerText.replace(/\s+/g, ' ').slice(0, 500), inputs: [...d.querySelectorAll('input, textarea, select')].slice(0, 25).map(e => (e.getAttribute('aria-label') || e.tagName) + '=' + String(e.value).slice(0, 40)), buttons: [...d.querySelectorAll('button')].map(b => b.textContent.trim()).filter(Boolean).slice(0, 30) })).catch(e => String(e));
L.observe(`Authoring dialog: ${JSON.stringify(out.dialog).slice(0, 1500)}.`);
return out;
