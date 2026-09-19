// M21-11 - Reaction manual dice and equipment instances. Source: ReactionWindow.tsx (section "Pending reaction", "REACTION / n OF m",
// "Reaction weapon", details "Reaction manual dice" > input "Reaction rolls" (blank = seeded), non-finite -> alert "Enter finite dice
// values separated by spaces or commas.", "Return fire" -> {type:'react', manualRolls}, "Pass reaction"); MilestonePlay "Equipment and
// ammunition" > select "Equipment instance" + Charges / uses, Ammunition, Use item, Reload. Summed roll-over reference: Scout #1 Jump
// 5,7 -> 10,4 opens Overwatch with 2 Amber responders (M16-09). Rolls "1, 2" (score 3 < 8) miss on purpose, so no damage or morale.
if (!L.active || L.active.id !== 'M21-11' || L.active.interactions.length !== 2) return { aborted: 'M21-11 not at interaction 2', n: L.active?.interactions?.length };
const out = {};
const RW = () => P.locator('section[aria-label="Pending reaction"]');
const gv = async (loc) => (await loc.count()) === 1 && await loc.isVisible() && await loc.isEnabled();
const gBtn = async (loc) => { if (!(await gv(loc))) return 'unavailable (count ' + (await loc.count()) + ')'; await L.click(loc); await actWait(); await P.waitForTimeout(400); return 'pressed'; };
const gFill = async (loc, v) => { if (!(await gv(loc))) return 'unavailable'; await L.click(loc); await loc.fill(String(v)); await P.keyboard.press('Tab'); await P.waitForTimeout(250); return 'set'; };
const rw = () => P.evaluate(() => { const s = document.querySelector('section[aria-label="Pending reaction"]'); return s ? { label: s.querySelector('.section-label')?.textContent, hint: s.querySelector('p.hint')?.textContent, weapon: s.querySelector('select[aria-label="Reaction weapon"]')?.selectedOptions[0]?.textContent ?? null, rolls: s.querySelector('input[aria-label="Reaction rolls"]')?.value ?? null, alert: s.querySelector('[role="alert"]')?.textContent ?? null } : null; });
const ev = async () => { const s = await bstate(); return { latest: s.latest?.summary, details: s.latest?.details, msgs: s.messages, unit: s.unitHint, target: s.target?.label }; };
const equip = () => P.evaluate(() => { const sel = document.querySelector('section[aria-label="Combat controls"] select[aria-label="Equipment instance"]'); const box = sel?.closest('details'); return sel ? { chosen: sel.selectedOptions[0]?.textContent, options: [...sel.options].map(o => o.textContent), lines: box ? [...box.querySelectorAll('.property-line')].map(p => p.textContent) : null, buttons: box ? [...box.querySelectorAll('button')].map(b => b.textContent.trim() + ':' + (b.disabled ? 'disabled' : 'enabled')) : null } : null; });
const pre = await P.evaluate(() => document.querySelector('header small')?.textContent);
if (!['LIVE BATTLE', 'BOARD EDITOR', 'BATTLE SETUP'].includes(pre)) return { aborted: 'precondition', pre };

// continuation: interactions 1-2 were no-ops (the Battle panel was closed, so the setup's Back to board editor was not visible and the reference Load stayed hidden)

const c1 = {};
await L.step('Load the Summed roll-over reference battle (no automation); Scout #1 / Cyan: Movement destination 10, 4, 0 and Advanced movement mode Jump, Commit Jump (Overwatch opens); first responder: open "Reaction manual dice", enter "x" and press Return fire, then enter "1, 2" and press Return fire; second responder: Pass reaction', '"Reaction rolls" / "Reaction manual dice" resolve a reaction with entered dice', async () => {
  await h.ensurePanel('Battle panel'); await P.waitForTimeout(700);
  const back = P.locator('button', { hasText: /^Back to board editor$/ });
  for (let i = 0; i < await back.count(); i++) if (await back.nth(i).isVisible()) { await L.click(back.nth(i)); await P.waitForTimeout(1000); break; }
  c1.leftTo = await P.evaluate(() => document.querySelector('header small')?.textContent);
  if (c1.leftTo !== 'BOARD EDITOR') return;
  await h.ensurePanel('Battle panel'); await P.waitForTimeout(600);
  c1.load = await loadRef('Summed roll-over');
  c1.actor = await pickText(cc(), 'Active unit', 'Scout #1 / Cyan');
  await openSummaryIn(cc(), 'Movement');
  c1.dest = [await gFill(cc().locator('input[aria-label="Destination X"]'), 10), await gFill(cc().locator('input[aria-label="Destination Y"]'), 4), await gFill(cc().locator('input[aria-label="Destination Z"]'), 0)];
  await openSummaryIn(cc(), 'Advanced and forced movement');
  c1.mode = await pickText(cc(), 'Movement mode', 'Jump');
  if (!/^chosen/.test(c1.mode)) c1.modeOptions = await P.evaluate(() => [...(document.querySelector('section[aria-label="Combat controls"] select[aria-label="Movement mode"]')?.options ?? [])].map(o => o.value + '=' + o.textContent));
  c1.preview = await P.evaluate(() => { const sel = document.querySelector('section[aria-label="Combat controls"] select[aria-label="Movement mode"]'); return sel?.closest('details')?.querySelector('[aria-label="Movement preview"]')?.textContent ?? null; });
  c1.commit = await gBtn(cc().locator('button', { hasText: /^Commit Jump$/ }));
  c1.jump = await ev(); c1.w0 = await rw();
  if (c1.w0) {
    await openSummaryIn(RW(), 'Reaction manual dice');
    c1.bad = await gFill(RW().locator('input[aria-label="Reaction rolls"]'), 'x');
    c1.badPress = await gBtn(RW().locator('button', { hasText: /^Return fire$/ })); c1.wBad = await rw(); c1.evBad = (await ev()).latest;
    c1.good = await gFill(RW().locator('input[aria-label="Reaction rolls"]'), '1, 2');
    c1.fire = await gBtn(RW().locator('button', { hasText: /^Return fire$/ })); c1.evFire = await ev(); c1.w1 = await rw();
    if (c1.w1) { c1.pass = await gBtn(RW().locator('button', { hasText: /^Pass reaction$/ })); c1.evPass = await ev(); c1.w2 = await rw(); }
  }
  c1.log = await P.evaluate(() => { const c = document.querySelector('section[aria-label="Combat controls"]'); const d = [...(c?.querySelectorAll('details') ?? [])].find(x => /^Full event log/.test(x.querySelector('summary')?.textContent ?? '')); return d ? [...d.querySelectorAll('article, li, p')].map(e => e.textContent.replace(/\s+/g, ' ').trim()).filter(Boolean).slice(-8) : null; });
});
L.observe(`Left setup -> ${c1.leftTo}. Load ${JSON.stringify(c1.load)}; actor ${c1.actor}; destination ${JSON.stringify(c1.dest)}; mode ${c1.mode}${c1.modeOptions ? ' ' + JSON.stringify(c1.modeOptions) : ''}; preview "${c1.preview}"; Commit Jump ${c1.commit}: ${JSON.stringify(c1.jump)}; window ${JSON.stringify(c1.w0)}. Rolls "x" ${c1.bad}, Return fire ${c1.badPress}: window ${JSON.stringify(c1.wBad)}, latest "${c1.evBad}". Rolls "1, 2" ${c1.good}, Return fire ${c1.fire}: ${JSON.stringify(c1.evFire)}; window ${JSON.stringify(c1.w1)}. Pass reaction ${c1.pass}: ${JSON.stringify(c1.evPass)}; window ${JSON.stringify(c1.w2)}. Log tail ${JSON.stringify(c1.log)}.`);

const c2 = {};
await L.step('Scout #1: Equipment and ammunition — read the Equipment instance options; choose Medkit and press Use item; then choose Service rifle and read it', '"Equipment instance" selects which carried item an equipment action uses', async () => {
  c2.actor = await pickText(cc(), 'Active unit', 'Scout #1 / Cyan');
  await openSummaryIn(cc(), 'Equipment and ammunition');
  c2.start = await equip();
  c2.rifle0 = await pickText(cc(), 'Equipment instance', 'Service rifle'); c2.rifleBefore = await equip();
  c2.medkit = await pickText(cc(), 'Equipment instance', 'Medkit'); c2.medkitBefore = await equip();
  c2.use = await gBtn(cc().locator('button', { hasText: /^Use item$/ })); c2.useEv = await ev(); c2.medkitAfter = await equip();
  c2.rifle1 = await pickText(cc(), 'Equipment instance', 'Service rifle'); c2.rifleAfter = await equip();
});
L.observe(`Actor ${c2.actor}. Start ${JSON.stringify(c2.start)}. ${c2.rifle0}: ${JSON.stringify(c2.rifleBefore)}. ${c2.medkit}: ${JSON.stringify(c2.medkitBefore)}. Use item ${c2.use}: ${JSON.stringify(c2.useEv)}; Medkit after ${JSON.stringify(c2.medkitAfter)}. ${c2.rifle1}: ${JSON.stringify(c2.rifleAfter)}.`);

out.c1 = c1; out.c2 = c2;
out.diagnostics = L.active.errors;
out.interactions = L.active.interactions.map(x => ({ n: x.number, error: x.error ?? null }));
return out;
