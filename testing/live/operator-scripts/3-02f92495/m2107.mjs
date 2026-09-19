// M21-07 - Legacy area weapon template. Source: CombatPanel.tsx:175-176 (selected Weapon with targetShape !== 'single' builds a
// legacy AreaRule and previewArea from the active unit to the Target) and :767 (section "Legacy area weapon preview": "<SHAPE> WEAPON
// TEMPLATE", "Affected: …" or errors, and "Show weapon template on board" -> useSpatial authoredArea outline).
// Recorded setup: a circle weapon "QA Area Launcher" is authored and given to Designer Striker, then a Designer battle is set up on the
// campaign board (Striker 31,11 / Warden 31,16, open ground, 5 in apart) and saved as a setup for M21-08..M21-10.
if (L.active) return { aborted: 'mission active: ' + L.active.id };
const coords = await import('file:///C:/Users/Admin/AppData/Local/Temp/claude/D--AI-Workstation-Battleground-builder/02f92495-899e-49be-a155-e4fc77b77c8d/scratchpad/coords2.mjs?v=1402');
const path = await import('node:path');
const out = {};
const WEAPON = 'QA Area Launcher';
const D = () => P.locator('dialog.authoring-dialog[open]');
const gv = async (loc) => (await loc.count()) === 1 && await loc.isVisible() && await loc.isEnabled();
const gBtn = async (loc) => { if (!(await gv(loc))) return 'unavailable (count ' + (await loc.count()) + ')'; await L.click(loc); await P.waitForTimeout(450); return 'pressed'; };
const gFill = async (loc, v) => { if (!(await gv(loc))) return 'unavailable'; await setValue(loc, v); return 'set'; };
const gOpt = async (loc, want) => { if (!(await gv(loc))) return 'unavailable'; const opts = await loc.evaluate(e => [...e.options].map(o => ({ v: o.value, t: o.textContent }))); const o = opts.find(x => want(x)); if (!o) return 'no matching option in ' + JSON.stringify(opts.map(x => x.t)); await loc.selectOption(o.v); await P.waitForTimeout(350); return 'chosen ' + o.t; };
const openSum = async (scope, test) => { const loc = scope.locator('summary'); const k = await loc.count(); for (let i = 0; i < k; i++) { const s = loc.nth(i); const t = ((await s.textContent()) ?? '').trim(); if (test(t) && await s.isVisible()) { if (!(await s.evaluate(e => e.parentElement.open))) { await L.click(s); await P.waitForTimeout(300); } return t; } } return null; };
const dSave = async () => { const r = await gBtn(dialogButton('Save')); await P.waitForTimeout(600); const alert = await P.evaluate(() => document.querySelector('dialog.authoring-dialog[open] [role="alert"]')?.textContent ?? null); if (!alert && (await D().count()) === 1) await gBtn(dialogButton('Close')); await P.waitForTimeout(400); return r + (alert ? ' ALERT ' + alert : ''); };
const brand = () => P.evaluate(() => document.querySelector('header small')?.textContent ?? null);
const snapCanvas = () => P.evaluate(async () => { const c = document.querySelector('.board-canvas canvas'); if (!c) return null; const url = c.toDataURL(); const img = new Image(); img.src = url; await img.decode(); const k = document.createElement('canvas'); k.width = img.width; k.height = img.height; const g = k.getContext('2d'); g.drawImage(img, 0, 0); const d = g.getImageData(0, 0, k.width, k.height).data; const s = []; for (let i = 0; i < d.length; i += 4 * 97) s.push(d[i], d[i + 1], d[i + 2]); window.__qaSnap = window.__qaSnap || []; window.__qaSnap.push(s); return s.length / 3; });
const diffLast = () => P.evaluate(() => { const [a, b] = (window.__qaSnap || []).slice(-2); if (!a || !b) return null; let n = 0; for (let i = 0; i < a.length; i += 3) if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 30) n++; return { changed: n, sampled: a.length / 3 }; });
const pre = await brand();
if (pre !== 'BOARD EDITOR') return { aborted: 'precondition', pre };
const libNow = await lib();
if (!libNow.profiles.some(p => p.name === 'Designer Striker') || libNow.equipment.some(e => e.name === WEAPON)) return { aborted: 'library precondition', hasStriker: libNow.profiles.some(p => p.name === 'Designer Striker'), weaponExists: libNow.equipment.some(e => e.name === WEAPON) };

L.startMission('M21-07');

const c1 = {};
await L.step(`Recorded setup: Library > Equipment > New equipment "${WEAPON}" (Catalog kind weapon, Configure weapon, Target shape Circle), Save; Units > Edit Designer Striker: Add loadout item "${WEAPON}" x1, Save`, 'An area (circle) weapon exists and Designer Striker carries it', async () => {
  await h.ensurePanel('Library panel'); await P.waitForTimeout(600);
  c1.eq = await gBtn(cat('Equipment'));
  c1.new = await gBtn(P.locator('button[aria-label="New equipment"]')); await P.waitForTimeout(400);
  c1.name = await gFill(D().locator('textarea[aria-label="Item name"]'), WEAPON);
  c1.kind = await gOpt(D().locator('select[aria-label="Catalog kind"]'), o => o.v === 'weapon');
  c1.configure = await gBtn(D().locator('button', { hasText: /^Configure weapon$/ }));
  c1.shape = await gOpt(D().locator('select[aria-label="Target shape"]'), o => o.v === 'circle');
  c1.size = await P.evaluate(() => { const d = document.querySelector('dialog.authoring-dialog[open]'); const l = [...(d?.querySelectorAll('label') ?? [])].find(x => /Circle diameter/.test(x.textContent)); return l ? l.querySelector('input')?.value : null; });
  c1.saveEq = await dSave();
  c1.units = await gBtn(cat('Units'));
  c1.edit = await gBtn(P.locator('button[aria-label="Edit Designer Striker"]')); await P.waitForTimeout(400);
  c1.loadoutOpen = await openSum(D(), t => t.startsWith('Loadout ('));
  c1.add = await gBtn(D().locator('button', { hasText: /^Add loadout item$/ }));
  const rows = await P.evaluate(() => [...document.querySelectorAll('dialog.authoring-dialog[open] select')].map(s => s.getAttribute('aria-label')).filter(l => /^Loadout item \d+$/.test(l ?? '')));
  c1.rows = rows;
  c1.item = rows.length ? await gOpt(D().locator(`select[aria-label="${rows.at(-1)}"]`), o => o.t.startsWith(WEAPON)) : 'no loadout row';
  c1.saveUnit = await dSave();
  const d = await lib(); const e = d.equipment.find(x => x.name === WEAPON); const p = d.profiles.find(x => x.name === 'Designer Striker');
  c1.stored = { weapon: e ? { id: e.id, kind: e.kind, shape: e.weapon?.targetShape, size: e.weapon?.areaSize, bands: e.weapon?.rangeBands?.map(b => b.min + '-' + b.max), damage: e.weapon?.damage } : null, loadout: p?.loadout?.map(l => (d.equipment.find(x => x.id === l.equipmentId)?.name ?? l.equipmentId) + ' x' + l.quantity) ?? null };
  await h.ensurePanelClosed('Library panel'); await P.waitForTimeout(300);
});
L.observe(`Equipment ${c1.eq}; New equipment ${c1.new}; name ${c1.name}; kind ${c1.kind}; Configure weapon ${c1.configure}; shape ${c1.shape} (Circle diameter ${c1.size}); save ${c1.saveEq}. Units ${c1.units}; Edit Designer Striker ${c1.edit}; loadout section ${c1.loadoutOpen}; Add loadout item ${c1.add}; rows ${JSON.stringify(c1.rows)}; ${c1.item}; save ${c1.saveUnit}. Stored ${JSON.stringify(c1.stored)}.`);
if (c1.stored?.weapon?.shape !== 'circle' || !(c1.stored?.loadout ?? []).some(x => x.startsWith(WEAPON))) return { stop: 'weapon or loadout missing', c1 };

const c2 = {};
await L.step('Recorded setup: Camera > Top down and calibrate by hover; Battle panel: select only Designer Red and Designer Blue, name "Designer Area Battle", Begin setup; deploy Designer Striker at 31,11 and Designer Warden at 31,16; Rules & play: Whole team, Attack mechanic Designer check, Health stat Designer Vigour, Seed 7; Setup files > Save setup; Start battle (End turn if Designer Blue starts)', 'A live battle with Designer Striker (carrying the area weapon) 5 inches from Designer Warden', async () => {
  await h.ensurePanel('Camera panel'); await P.waitForTimeout(400);
  c2.top = await gBtn(P.getByRole('button', { name: 'Top down', exact: true })); await P.waitForTimeout(1500);
  await h.ensurePanelClosed('Camera panel'); await P.waitForTimeout(600);
  const res = await coords.calibrateVerified(P, [[8, 8], [18, 18], [31, 11]], 1);
  c2.cal = { ok: res.check?.ok, worst: res.check?.worstError };
  if (!res.cal || !res.check.ok) { c2.skipped = 'calibration failed'; return; }
  ctx.vars.cal36 = res.cal;
  await h.ensurePanel('Battle panel'); await P.waitForTimeout(700);
  const teamBtns = bp().locator('.entity-list button');
  const listTeams = () => teamBtns.evaluateAll(b => b.map(x => ({ t: x.textContent.trim(), p: x.getAttribute('aria-pressed') })).filter(x => /\d+ units?/.test(x.t)));
  for (let i = 0; i < 20; i++) { if ((await listTeams()).some(x => x.t.startsWith('Designer Blue'))) break; await P.waitForTimeout(300); }
  await P.waitForTimeout(1500);
  const sync = async () => { const texts = await teamBtns.evaluateAll(b => b.map(x => x.textContent.trim())); for (let i = 0; i < texts.length; i++) { if (!/\d+ units?/.test(texts[i])) continue; const want = texts[i].startsWith('Designer Red') || texts[i].startsWith('Designer Blue'); const b = teamBtns.nth(i); const on = (await b.getAttribute('aria-pressed')) === 'true'; if (on !== want && await b.isVisible()) { await L.click(b); await P.waitForTimeout(300); } } };
  await sync(); let sel = (await listTeams()).filter(x => x.p === 'true').map(x => x.t);
  if (!(sel.length === 2 && sel.every(t => t.startsWith('Designer ')))) { await P.waitForTimeout(1500); await sync(); sel = (await listTeams()).filter(x => x.p === 'true').map(x => x.t); }
  c2.teams = sel;
  if (!(sel.length === 2 && sel.every(t => t.startsWith('Designer ')))) { c2.skipped = 'team selection not verified'; return; }
  c2.name = await gFill(bp().locator('textarea[aria-label="Battle name"]'), 'Designer Area Battle');
  c2.begin = await gBtn(bp().locator('button', { hasText: /^Begin setup$/ })); await P.waitForTimeout(800);
  const roster = bp().locator('.deployment-roster button'); const rtexts = await roster.evaluateAll(b => b.map(x => x.textContent.trim().replace(/\s+/g, ' ')));
  c2.deploy = [];
  for (const [prof, x, y] of [['Designer Striker', 31, 11], ['Designer Warden', 31, 16]]) {
    const i = rtexts.findIndex(t => t.includes(prof)); if (i < 0 || !(await roster.nth(i).isVisible())) { c2.deploy.push(prof + ': no row'); continue; }
    await L.click(roster.nth(i)); await P.waitForTimeout(300);
    const arm = await gBtn(bp().locator('section[aria-label="Selected unit"] button', { hasText: /Arm placement/ }));
    if (arm === 'pressed') { const s = coords.screenFor(ctx.vars.cal36, x, y); await P.mouse.move(s.sx, s.sy, { steps: 12 }); await P.waitForTimeout(300); await P.mouse.down(); await P.waitForTimeout(60); await P.mouse.up(); await P.waitForTimeout(800); }
    c2.deploy.push(prof + ': arm ' + arm);
  }
  c2.roster = await roster.evaluateAll(b => b.map(x => x.textContent.trim().replace(/\s+/g, ' ')));
  c2.rulesView = await gBtn(bp().locator('nav[aria-label="Battle setup views"] button', { hasText: /Rules & play/ }));
  const cs2 = bp().locator('section[aria-label="Battle start"]');
  await openSum(cs2, t => t === 'Checks and objective');
  c2.rules = [await gOpt(cs2.locator('select[aria-label="Turn structure"]'), o => o.v === 'team'), await gOpt(cs2.locator('select[aria-label="Attack mechanic"]'), o => o.t === 'Designer check'), await gOpt(cs2.locator('select[aria-label="Health stat"]'), o => o.t === 'Designer Vigour'), await gFill(cs2.locator('input[aria-label="Seed"]'), 7)];
  await openSum(bp(), t => t === 'Setup files');
  c2.saveSetup = await gBtn(bp().locator('button', { hasText: /^Save setup$/ })); await P.waitForTimeout(500);
  c2.saveMsg = await P.evaluate(() => [...document.querySelectorAll('aside[id^="workspace-panel-"] p[role="status"]')].map(p => p.textContent).join(' | '));
  c2.savedSetups = await P.evaluate(() => (JSON.parse(localStorage.getItem('nexus.battle.setups.v1') || '[]')).map(s => s.name + ' (' + s.units.filter(u => u.position).length + '/' + s.units.length + ' placed)'));
  c2.start = await gBtn(cs2.locator('button', { hasText: /^Start battle$/ })); await P.waitForTimeout(1500);
  c2.startMsgs = await P.evaluate(() => [...document.querySelectorAll('section[aria-label="Battle start"] [role="alert"], section[aria-label="Battle start"] [role="status"]')].map(p => p.textContent));
  let s = await bstate(); c2.live = { brand: s.brand, header: s.header, live: s.liveStatus };
  if (/Designer Blue/.test((s.liveStatus ?? []).join(' '))) { c2.endTurn = await press(endTurnBtn()); s = await bstate(); c2.live2 = s.liveStatus; }
});
L.observe(`Top down ${c2.top}; calibration ${JSON.stringify(c2.cal)}. Teams ${JSON.stringify(c2.teams)}; name ${c2.name}; Begin setup ${c2.begin}; deploy ${JSON.stringify(c2.deploy)}; roster ${JSON.stringify(c2.roster)}. Rules & play ${c2.rulesView}: ${JSON.stringify(c2.rules)}. Save setup ${c2.saveSetup} "${c2.saveMsg}"; saved setups ${JSON.stringify(c2.savedSetups)}. Start battle ${c2.start} ${JSON.stringify(c2.startMsgs)}; ${JSON.stringify(c2.live)}${c2.endTurn ? `; End turn ${c2.endTurn} -> ${JSON.stringify(c2.live2)}` : ''}${c2.skipped ? ' SKIPPED ' + c2.skipped : ''}.`);
if (c2.live?.brand !== 'LIVE BATTLE') return { stop: 'no live battle', c1, c2 };

const c3 = {};
await L.step(`Active unit Designer Striker; Weapon "${WEAPON}"; Target Designer Warden; read the "Legacy area weapon preview" section`, '"Legacy area weapon preview" lists area weapons and previews the affected units', async () => {
  c3.actor = await gOpt(cc().locator('select[aria-label="Active unit"]'), o => o.t.startsWith('Designer Striker'));
  c3.weaponOptions = await P.evaluate(() => [...(document.querySelector('section[aria-label="Combat controls"] select[aria-label="Weapon"]')?.options ?? [])].map(o => o.textContent.trim()));
  c3.weapon = await gOpt(cc().locator('select[aria-label="Weapon"]'), o => o.t.trim().startsWith(WEAPON));
  c3.target = await gOpt(cc().locator('select[aria-label="Target"]'), o => o.t.startsWith('Designer Warden'));
  await P.waitForTimeout(500);
  c3.preview = await P.evaluate(() => { const s = document.querySelector('section[aria-label="Legacy area weapon preview"]'); return s ? { cls: s.className, heading: s.querySelector('b')?.textContent, text: s.querySelector('p')?.textContent, button: [...s.querySelectorAll('button')].map(b => b.textContent.trim() + (b.disabled ? ':disabled' : ':enabled')) } : null; });
  c3.attackBtn = (await bstate()).buttons?.['Ranged attack'] ?? null;
  c3.singleCheck = await gOpt(cc().locator('select[aria-label="Weapon"]'), o => !o.t.trim().startsWith(WEAPON));
  c3.previewSingle = await P.evaluate(() => !!document.querySelector('section[aria-label="Legacy area weapon preview"]'));
  c3.back = await gOpt(cc().locator('select[aria-label="Weapon"]'), o => o.t.trim().startsWith(WEAPON)); await P.waitForTimeout(400);
});
L.observe(`Actor ${c3.actor}; Weapon options ${JSON.stringify(c3.weaponOptions)}; ${c3.weapon}; target ${c3.target}. Preview ${JSON.stringify(c3.preview)}; Ranged attack ${c3.attackBtn}. With the other weapon option (${c3.singleCheck}) the preview section present: ${c3.previewSingle}; back to the area weapon ${c3.back}.`);

const c4 = {};
await L.step('Press "Show weapon template on board" and compare the board canvas before and after', '"Show weapon template on board" draws the weapon template on the board', async () => {
  await P.mouse.move(700, 5);
  await P.waitForTimeout(600); c4.a = await snapCanvas();
  c4.press = await press(P.locator('section[aria-label="Legacy area weapon preview"] button', { hasText: /^Show weapon template on board$/ }));
  await P.waitForTimeout(900); c4.b = await snapCanvas();
  c4.diff = await diffLast();
  const box = await P.locator('.board-canvas canvas').first().boundingBox();
  if (box) { const s = coords.screenFor(ctx.vars.cal36, 31, 16); await P.screenshot({ path: path.join(L.directory, 'M21-07-weapon-template.png'), clip: { x: Math.max(0, s.sx - 160), y: Math.max(0, s.sy - 160), width: 320, height: 320 } }); c4.shot = 'M21-07-weapon-template.png'; }
});
L.observe(`Show weapon template on board ${c4.press}; canvas samples ${c4.a}/${c4.b}; changed ${JSON.stringify(c4.diff)}; zoomed screenshot ${c4.shot}.`);

out.c1 = c1; out.c2 = c2; out.c3 = c3; out.c4 = c4;
out.diagnostics = L.active.errors;
out.interactions = L.active.interactions.map(x => ({ n: x.number, error: x.error ?? null }));
return out;
