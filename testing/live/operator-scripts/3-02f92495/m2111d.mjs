// M21-11 continuation after interaction 6. Interaction 7: Export the Designer battle and read the reaction attack's recorded dice.
// Interaction 8: a fresh Summed roll-over reference battle (no Jump, so no authored interrupt) for Equipment instance + Use item.
if (!L.active || L.active.id !== 'M21-11' || L.active.interactions.length !== 6) return { aborted: 'M21-11 not at interaction 6', n: L.active?.interactions?.length };
const fs = await import('node:fs'); const path = await import('node:path');
const out = {};
const gv = async (loc) => (await loc.count()) === 1 && await loc.isVisible() && await loc.isEnabled();
const gBtn = async (loc) => { if (!(await gv(loc))) return 'unavailable (count ' + (await loc.count()) + ')'; await L.click(loc); await actWait(); await P.waitForTimeout(400); return 'pressed'; };
const downloads = () => fs.readdirSync(L.directory).filter(f => /\.json$/.test(f) && !/report\.json$/.test(f));
const equip = () => P.evaluate(() => { const sel = document.querySelector('section[aria-label="Combat controls"] select[aria-label="Equipment instance"]'); const box = sel?.closest('details'); return sel ? { chosen: sel.selectedOptions[0]?.textContent, options: [...sel.options].map(o => o.textContent), lines: box ? [...box.querySelectorAll('.property-line')].map(p => p.textContent) : null } : null; });
const ev = async () => { const s = await bstate(); return { latest: s.latest?.summary, details: s.latest?.details, msgs: s.messages, unit: s.unitHint }; };

const c7 = {};
await L.step('Combat controls > Export the Designer battle and read the reaction attack event and its recorded check dice', 'The reaction attack used the entered dice 1, 2', async () => {
  await openSummaryIn(cc(), 'Battle files and examples');
  const before = new Set(downloads());
  c7.export = await gBtn(cc().locator('button', { hasText: /^Export$/ })); await P.waitForTimeout(1500);
  c7.file = downloads().find(f => !before.has(f)) ?? null;
  if (c7.file) {
    const j = JSON.parse(fs.readFileSync(path.join(L.directory, c7.file), 'utf8'));
    const rt = j.runtime ?? j;
    const evs = rt.events ?? [];
    const rev = [...evs].reverse().find(e => /Reaction attack resolved/.test(e.summary ?? ''));
    c7.event = rev ? { summary: rev.summary, details: rev.details } : null;
    const walk = (o, hits, p = '') => { if (!o || typeof o !== 'object') return; if (Array.isArray(o.rolls) && o.rolls.length) hits.push({ path: p, rolls: o.rolls, manual: o.manual ?? o.manualRolls ?? null, success: o.success ?? null, score: o.score ?? null }); for (const [k, v] of Object.entries(o)) if (v && typeof v === 'object') walk(v, hits, p + '.' + k); };
    const hits = []; walk(rt.checkLog ?? rt.checks ?? rt.diceLog ?? {}, hits, 'log');
    if (!hits.length) walk(rev ?? {}, hits, 'event');
    c7.dice = hits.slice(-4);
    c7.keys = Object.keys(rt).slice(0, 30);
    c7.manualFlags = JSON.stringify(rt).match(/"manualRolls":\s*\[[^\]]*\]/g)?.slice(-3) ?? null;
  }
});
L.observe(`Export ${c7.export} -> ${c7.file}. Reaction event ${JSON.stringify(c7.event)}. Recorded dice ${JSON.stringify(c7.dice)}; manualRolls entries ${JSON.stringify(c7.manualFlags)}; runtime keys ${JSON.stringify(c7.keys)}.`);

const c8 = {};
await L.step('Back to board editor; load a fresh Summed roll-over reference battle; Scout #1 / Cyan: Equipment instance Service rifle (read), Medkit (read), Use item, read Medkit, then Service rifle again', '"Equipment instance" selects which carried item an equipment action uses', async () => {
  const back = P.locator('button', { hasText: /^Back to board editor$/ });
  for (let i = 0; i < await back.count(); i++) if (await back.nth(i).isVisible()) { await L.click(back.nth(i)); await P.waitForTimeout(1000); break; }
  await h.ensurePanel('Battle panel'); await P.waitForTimeout(600);
  c8.load = await loadRef('Summed roll-over');
  c8.actor = await pickText(cc(), 'Active unit', 'Scout #1 / Cyan');
  await openSummaryIn(cc(), 'Equipment and ammunition');
  c8.options = (await equip())?.options;
  c8.r0 = await pickText(cc(), 'Equipment instance', 'Service rifle'); c8.rifleBefore = await equip();
  c8.m0 = await pickText(cc(), 'Equipment instance', 'Medkit'); c8.medkitBefore = await equip();
  c8.use = await gBtn(cc().locator('button', { hasText: /^Use item$/ })); c8.useEv = await ev(); c8.medkitAfter = await equip();
  c8.r1 = await pickText(cc(), 'Equipment instance', 'Service rifle'); c8.rifleAfter = await equip();
});
L.observe(`Load ${JSON.stringify(c8.load)}; actor ${c8.actor}; options ${JSON.stringify(c8.options)}. Service rifle ${JSON.stringify(c8.rifleBefore?.lines)}; Medkit ${JSON.stringify(c8.medkitBefore?.lines)}; Use item ${c8.use}: ${JSON.stringify(c8.useEv)}; Medkit after ${JSON.stringify(c8.medkitAfter?.lines)}; Service rifle after ${JSON.stringify(c8.rifleAfter?.lines)}.`);

out.c7 = c7; out.c8 = c8;
out.diagnostics = L.active.errors;
out.interactions = L.active.interactions.map(x => ({ n: x.number, error: x.error ?? null }));
return out;
