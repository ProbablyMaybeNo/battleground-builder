// M21-11 continuation after interaction 4. The reference Jump opened an *authored* interrupt ("Pending interrupt": Resolve reaction /
// Pass, enabled only for the current responder as Active unit), not the rules-level ReactionWindow that carries "Reaction manual dice"
// (runtime.reaction, UI battles with Reaction settings, as in M15-07). Interaction 5: pass both authored responders, then test
// Equipment instance on Scout #1. Interaction 6: restore the Designer setup (Striker 31.5,11.5 / Warden 31.5,16.5), configure reactions
// (After being attacked + After enemy movement, 1 per unit per round), start, move Striker 1 in to open "Pending reaction", then use
// Reaction manual dice ("x" refused, "1, 2" resolves).
if (!L.active || L.active.id !== 'M21-11' || L.active.interactions.length !== 4) return { aborted: 'M21-11 not at interaction 4', n: L.active?.interactions?.length };
const out = {};
const RW = () => P.locator('section[aria-label="Pending reaction"]');
const PI = () => P.locator('section[aria-label="Pending interrupt"]');
const gv = async (loc) => (await loc.count()) === 1 && await loc.isVisible() && await loc.isEnabled();
const gBtn = async (loc) => { if (!(await gv(loc))) return 'unavailable (count ' + (await loc.count()) + ')'; await L.click(loc); await actWait(); await P.waitForTimeout(400); return 'pressed'; };
const gFill = async (loc, v) => { if (!(await gv(loc))) return 'unavailable'; await L.click(loc); await loc.fill(String(v)); await P.keyboard.press('Tab'); await P.waitForTimeout(250); return 'set'; };
const gOpt = async (loc, want) => { if (!(await gv(loc))) return 'unavailable'; const opts = await loc.evaluate(e => [...e.options].map(o => ({ v: o.value, t: o.textContent }))); const o = opts.find(x => want(x)); if (!o) return 'no matching option in ' + JSON.stringify(opts.map(x => x.t)); await loc.selectOption(o.v); await P.waitForTimeout(350); return 'chosen ' + o.t; };
const rw = () => P.evaluate(() => { const s = document.querySelector('section[aria-label="Pending reaction"]'); return s ? { label: s.querySelector('.section-label')?.textContent, hint: s.querySelector('p.hint')?.textContent, weapon: s.querySelector('select[aria-label="Reaction weapon"]')?.selectedOptions[0]?.textContent ?? null, rolls: s.querySelector('input[aria-label="Reaction rolls"]')?.value ?? null, alert: s.querySelector('[role="alert"]')?.textContent ?? null } : null; });
const pi = () => P.evaluate(() => { const s = document.querySelector('section[aria-label="Pending interrupt"]'); return s ? { head: s.querySelector('b')?.textContent, text: s.querySelector('p')?.textContent, buttons: [...s.querySelectorAll('button')].map(b => b.textContent.trim() + ':' + (b.disabled ? 'disabled' : 'enabled')) } : null; });
const ev = async () => { const s = await bstate(); return { latest: s.latest?.summary, details: s.latest?.details, msgs: s.messages, unit: s.unitHint }; };
const equip = () => P.evaluate(() => { const sel = document.querySelector('section[aria-label="Combat controls"] select[aria-label="Equipment instance"]'); const box = sel?.closest('details'); return sel ? { chosen: sel.selectedOptions[0]?.textContent, lines: box ? [...box.querySelectorAll('.property-line')].map(p => p.textContent) : null } : null; });

const c5 = {};
await L.step('Reference battle: pass the pending authored interrupt for each responder (Active unit = the named responder, "Pass"); then Scout #1: Equipment instance Service rifle (read), Medkit (read), Use item, read Medkit, then Service rifle again', '"Equipment instance" selects which carried item an equipment action uses', async () => {
  c5.pi0 = await pi(); c5.passes = [];
  for (let k = 0; k < 3; k++) {
    const p = await pi(); if (!p) break;
    const who = (p.text?.match(/paused for (.+?)\. /) ?? [null, null])[1];
    const sel = who ? await gOpt(cc().locator('select[aria-label="Active unit"]'), o => o.t.startsWith(who + ' /') || o.t === who) : 'no responder name';
    const pass = await gBtn(PI().locator('button', { hasText: /^Pass$/ }));
    c5.passes.push({ who, sel, pass, after: (await ev()).latest });
  }
  c5.pi1 = await pi(); c5.jumpDone = await ev();
  c5.actor = await pickText(cc(), 'Active unit', 'Scout #1 / Cyan');
  await openSummaryIn(cc(), 'Equipment and ammunition');
  c5.r0 = await pickText(cc(), 'Equipment instance', 'Service rifle'); c5.rifleBefore = await equip();
  c5.m0 = await pickText(cc(), 'Equipment instance', 'Medkit'); c5.medkitBefore = await equip();
  c5.use = await gBtn(cc().locator('button', { hasText: /^Use item$/ })); c5.useEv = await ev(); c5.medkitAfter = await equip();
  c5.r1 = await pickText(cc(), 'Equipment instance', 'Service rifle'); c5.rifleAfter = await equip();
});
L.observe(`Pending interrupt ${JSON.stringify(c5.pi0)}; passes ${JSON.stringify(c5.passes)}; after ${JSON.stringify(c5.pi1)}; ${JSON.stringify(c5.jumpDone)}. Actor ${c5.actor}. Service rifle ${JSON.stringify(c5.rifleBefore)}; Medkit ${JSON.stringify(c5.medkitBefore)}; Use item ${c5.use}: ${JSON.stringify(c5.useEv)}; Medkit after ${JSON.stringify(c5.medkitAfter)}; Service rifle after ${JSON.stringify(c5.rifleAfter)}.`);

const c6 = {};
await L.step('Back to board editor; Saved setups & files: restore the Designer "Imported battle" (2 units); Rules & play: Attack mechanic Designer check, Health stat Designer Vigour, Configure reactions (After being attacked, After enemy movement, 1 per unit per round), Start battle (End turn if Designer Blue starts); Designer Striker moves to 31.5, 12.5; in "Pending reaction" open Reaction manual dice, enter "x" and Return fire, then "1, 2" and Return fire', '"Reaction rolls" / "Reaction manual dice" resolve a reaction with entered dice', async () => {
  const back = P.locator('button', { hasText: /^Back to board editor$/ });
  for (let i = 0; i < await back.count(); i++) if (await back.nth(i).isVisible()) { await L.click(back.nth(i)); await P.waitForTimeout(1000); break; }
  await h.ensurePanel('Battle panel'); await P.waitForTimeout(700);
  await openSummaryIn(bp(), 'Saved setups & files');
  const id = await P.evaluate(() => (JSON.parse(localStorage.getItem('nexus.battle.setups.v1') || '[]').find(s => s.units.length === 2 && s.units.some(u => u.profileSnapshot?.name === 'Designer Striker')) ?? {}).id ?? null);
  c6.recordId = id;
  c6.choose = id ? await gOpt(bp().locator('select[aria-label="Saved battle"]'), o => o.v === id) : 'no Designer record';
  c6.restore = await gBtn(bp().locator('button', { hasText: /^Restore saved setup$/ })); await P.waitForTimeout(800);
  c6.roster = await bp().locator('.deployment-roster button').evaluateAll(b => b.map(x => x.textContent.trim().replace(/\s+/g, ' ')));
  const nav = bp().locator('nav[aria-label="Battle setup views"] button'); if ((await nav.count()) >= 2) { await L.click(nav.nth(1)); await P.waitForTimeout(500); }
  const cs2 = bp().locator('section[aria-label="Battle start"]');
  await openSummaryIn(cs2, 'Checks and objective');
  c6.rules = [await gOpt(cs2.locator('select[aria-label="Turn structure"]'), o => o.v === 'team'), await gOpt(cs2.locator('select[aria-label="Attack mechanic"]'), o => o.t === 'Designer check'), await gOpt(cs2.locator('select[aria-label="Health stat"]'), o => o.t === 'Designer Vigour')];
  const rs = cs2.locator('section[aria-label="Reaction settings"]');
  c6.reactBefore = await P.evaluate(() => document.querySelector('section[aria-label="Reaction settings"] .property-line')?.textContent?.trim() ?? null);
  c6.configure = await gBtn(rs.locator('button', { hasText: /^Configure reactions$/ })); await P.waitForTimeout(300);
  const D = P.locator('dialog.authoring-dialog[open]');
  for (const t of ['After being attacked', 'After enemy movement']) { const sw = D.locator('button[role="switch"]', { hasText: t }); if ((await sw.count()) === 1 && await sw.isVisible() && (await sw.getAttribute('aria-checked')) !== 'true') { await L.click(sw); await P.waitForTimeout(150); } }
  c6.per = await gFill(D.locator('input[aria-label="Reactions per unit per round"]'), 1);
  c6.dialog = await P.evaluate(() => { const d = document.querySelector('dialog.authoring-dialog[open]'); return d ? [...d.querySelectorAll('button[role="switch"]')].map(b => b.textContent.trim() + '=' + b.getAttribute('aria-checked')) : null; });
  c6.save = await gBtn(D.locator('button', { hasText: /^Save reactions$/ }));
  if ((await D.count()) === 1) await gBtn(D.locator('button', { hasText: /^Close$/ }));
  c6.reactAfter = await P.evaluate(() => document.querySelector('section[aria-label="Reaction settings"] .property-line')?.textContent?.trim() ?? null);
  c6.start = await gBtn(cs2.locator('button', { hasText: /^Start battle$/ })); await P.waitForTimeout(1200);
  let s = await bstate(); c6.live = { brand: s.brand, live: s.liveStatus };
  if (/Designer Blue/.test((s.liveStatus ?? []).join(' '))) { c6.endTurn = await press(endTurnBtn()); s = await bstate(); c6.live2 = s.liveStatus; }
  c6.actor = await gOpt(cc().locator('select[aria-label="Active unit"]'), o => o.t.startsWith('Designer Striker'));
  c6.move = await moveTo(31.5, 12.5);
  c6.w0 = await rw();
  if (c6.w0) {
    await openSummaryIn(RW(), 'Reaction manual dice');
    c6.bad = await gFill(RW().locator('input[aria-label="Reaction rolls"]'), 'x');
    c6.badPress = await gBtn(RW().locator('button', { hasText: /^Return fire$/ })); c6.wBad = await rw();
    c6.good = await gFill(RW().locator('input[aria-label="Reaction rolls"]'), '1, 2');
    c6.fire = await gBtn(RW().locator('button', { hasText: /^Return fire$/ })); c6.evFire = await ev(); c6.w1 = await rw();
  }
});
L.observe(`Designer record ${c6.recordId}: ${c6.choose}; Restore ${c6.restore}; roster ${JSON.stringify(c6.roster)}. Rules ${JSON.stringify(c6.rules)}. Reactions "${c6.reactBefore}" -> Configure ${c6.configure}; per round ${c6.per}; switches ${JSON.stringify(c6.dialog)}; Save ${c6.save} -> "${c6.reactAfter}". Start ${c6.start}: ${JSON.stringify(c6.live)}${c6.endTurn ? `; End turn ${c6.endTurn} -> ${JSON.stringify(c6.live2)}` : ''}. Actor ${c6.actor}; move ${JSON.stringify(c6.move)}. Window ${JSON.stringify(c6.w0)}. Rolls "x" ${c6.bad}, Return fire ${c6.badPress} -> ${JSON.stringify(c6.wBad)}. Rolls "1, 2" ${c6.good}, Return fire ${c6.fire} -> ${JSON.stringify(c6.evFire)}; window after ${JSON.stringify(c6.w1)}.`);

out.c5 = c5; out.c6 = c6;
out.diagnostics = L.active.errors;
out.interactions = L.active.interactions.map(x => ({ n: x.number, error: x.error ?? null }));
return out;
