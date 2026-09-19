// M20-04 part B retry (continuation after interaction 8, whose team clicks raced BattlePanel's async default selection and began a
// Team Alpha setup; Start refused "Place every model before starting the battle."). This run leaves that setup first, waits for the
// team list, toggles teams one at a time re-reading aria-pressed, verifies the selection, and opens "Checks and objective".
// Original header: deploy both Designer teams, play to a custom victory (Objective + Points to win 1,
// Capture), save and reload the battle (interactions 8-10), then return to the editor and confirm the authored board and library
// content (interaction 11). Mapping ctx.vars.cal20 (Top down, verified in interaction 5); readouts are dead in BATTLE SETUP.
if (!L.active || L.active.id !== 'M20-04' || L.active.interactions.length !== 9) return { aborted: 'M20-04 not at interaction 9', n: L.active?.interactions?.length };
if (!ctx.vars.cal20) return { aborted: 'no cal20' };
const coords = await import('file:///C:/Users/Admin/AppData/Local/Temp/claude/D--AI-Workstation-Battleground-builder/02f92495-899e-49be-a155-e4fc77b77c8d/scratchpad/coords2.mjs?v=1402');
const out = {};
const EXPECT = { structures: ['deb85020', '68abdfc3'], marker: 'cca40edb' };
const gv = async (loc) => (await loc.count()) === 1 && await loc.isVisible() && await loc.isEnabled();
const gBtn = async (loc) => { if (!(await gv(loc))) return 'unavailable (count ' + (await loc.count()) + ')'; await L.click(loc); await P.waitForTimeout(500); return 'pressed'; };
const gFill = async (loc, v) => { if (!(await gv(loc))) return 'unavailable'; await setValue(loc, v); return 'set'; };
const gOpt = async (loc, want) => { if (!(await gv(loc))) return 'unavailable'; const opts = await loc.evaluate(e => [...e.options].map(o => ({ v: o.value, t: o.textContent }))); const o = opts.find(x => want(x)); if (!o) return 'no matching option in ' + JSON.stringify(opts.map(x => x.t)); await loc.selectOption(o.v); await P.waitForTimeout(300); return 'chosen ' + o.t; };
const clickCell = async (x, y) => { const s = coords.screenFor(ctx.vars.cal20, x, y); await P.mouse.move(s.sx, s.sy, { steps: 12 }); await P.waitForTimeout(300); await P.mouse.down(); await P.waitForTimeout(60); await P.mouse.up(); await P.waitForTimeout(800); return [s.sx, s.sy]; };
const brand = () => P.evaluate(() => document.querySelector('header small')?.textContent ?? null);
const editorBoard = () => P.evaluate(() => { const b = JSON.parse(localStorage.getItem('nexus.board.draft.v1')); return { name: b.name, width: b.width, depth: b.depth, structures: b.structures.map(s => s.id.slice(0, 8) + ' ' + s.name + ' ' + s.x + ',' + s.y + ' ' + s.parts.map(p => p.w + 'x' + p.d).join('+')), markers: b.markers.map(m => m.id.slice(0, 8) + ' ' + m.name + ' ' + m.type + ' ' + m.x + ',' + m.y + ' ' + m.w + 'x' + m.d) }; });

// Interaction 10: Start refused "Invalid battle runtime: Health must support zero and positive values." because Designer Vigour
// was authored 1-10. Edit it to 0-10 through the Library (a setup snapshots the library at Begin setup, so setup is redone next).
const c4b = {};
await L.step('Back to board editor (leaving the setup); Library panel > Stats > Edit Designer Vigour: Minimum 0; Save', 'The authored stat can serve as a health stat (it supports zero)', async () => {
  const back1 = P.locator('button', { hasText: /^Back to board editor$/ });
  for (let i = 0; i < await back1.count(); i++) if (await back1.nth(i).isVisible()) { await L.click(back1.nth(i)); await P.waitForTimeout(1000); break; }
  c4b.left = await brand();
  await h.ensurePanel('Library panel'); await P.waitForTimeout(600);
  c4b.stats = await gBtn(cat('Stats'));
  c4b.edit = await gBtn(P.locator('button[aria-label="Edit Designer Vigour"]')); await P.waitForTimeout(400);
  const dd = P.locator('dialog.authoring-dialog[open]');
  c4b.min = await gFill(dd.locator('input[aria-label="Minimum"]'), 0);
  c4b.save = await gBtn(dialogButton('Save')); await P.waitForTimeout(600);
  c4b.alert = await P.evaluate(() => document.querySelector('dialog.authoring-dialog[open] [role="alert"]')?.textContent ?? null);
  if ((await dd.count()) === 1) c4b.close = await gBtn(dialogButton('Close'));
  const doc = await lib(); const st = doc.stats.find(x => x.name === 'Designer Vigour'); c4b.stored = st ? st.min + '–' + st.max : null;
  c4b.profiles = doc.profiles.filter(p => /^Designer /.test(p.name)).map(p => p.name + ' ' + (st ? p.stats[st.id] : '?'));
});
L.observe(`Left the setup (${c4b.left}); Stats ${c4b.stats}; Edit Designer Vigour ${c4b.edit}; Minimum ${c4b.min}; Save ${c4b.save}${c4b.alert ? ' ALERT ' + c4b.alert : ''}${c4b.close ? '; Close ' + c4b.close : ''}. Stored Designer Vigour ${c4b.stored}; profiles ${JSON.stringify(c4b.profiles)}.`);
if (c4b.stored !== '0–10') return { stop: 'stat not updated', c4b };

const c5 = {};
await L.step('Back to board editor (leaving the Team Alpha setup begun in interaction 8); Battle panel: wait for the team list, select only Designer Red and Designer Blue, Battle name "Designer Battle", Begin setup; deploy Designer Striker at 14,8 (beside the Objective) and Designer Warden at 21,3; Rules & play: Whole team, Attack mechanic "Designer check", Health stat "Designer Vigour", Objective "Objective", Points to win 1, Seed 7; Start battle', 'Both new teams deploy and a battle with a custom victory (capture the objective once) starts', async () => {
  const back0 = P.locator('button', { hasText: /^Back to board editor$/ });
  for (let i = 0; i < await back0.count(); i++) if (await back0.nth(i).isVisible()) { await L.click(back0.nth(i)); await P.waitForTimeout(1000); break; }
  c5.left = await brand();
  await h.ensurePanel('Battle panel'); await P.waitForTimeout(700);
  const teamBtns = bp().locator('.entity-list button');
  const listTeams = () => teamBtns.evaluateAll(b => b.map(x => ({ t: x.textContent.trim(), p: x.getAttribute('aria-pressed') })).filter(x => /\d+ units?/.test(x.t)));
  for (let i = 0; i < 20; i++) { if ((await listTeams()).some(x => x.t.startsWith('Designer Blue'))) break; await P.waitForTimeout(300); }
  await P.waitForTimeout(1500);
  c5.teamsBefore = (await listTeams()).map(x => x.t + (x.p === 'true' ? ' [on]' : ''));
  const sync = async () => { const texts = await teamBtns.evaluateAll(b => b.map(x => x.textContent.trim())); for (let i = 0; i < texts.length; i++) { if (!/\d+ units?/.test(texts[i])) continue; const want = texts[i].startsWith('Designer Red') || texts[i].startsWith('Designer Blue'); const b = teamBtns.nth(i); const on = (await b.getAttribute('aria-pressed')) === 'true'; if (on !== want && await b.isVisible()) { await L.click(b); await P.waitForTimeout(300); } } };
  await sync();
  let sel = (await listTeams()).filter(x => x.p === 'true').map(x => x.t);
  if (!(sel.length === 2 && sel.every(t => t.startsWith('Designer ')))) { await P.waitForTimeout(1500); await sync(); sel = (await listTeams()).filter(x => x.p === 'true').map(x => x.t); }
  c5.teamsAfter = sel;
  if (!(sel.length === 2 && sel.every(t => t.startsWith('Designer ')))) { c5.skipped = 'team selection not verified'; return; }
  c5.name = await gFill(bp().locator('textarea[aria-label="Battle name"]'), 'Designer Battle');
  c5.begin = await gBtn(bp().locator('button', { hasText: /^Begin setup$/ })); await P.waitForTimeout(800);
  c5.brand = await brand();
  const roster = bp().locator('.deployment-roster button');
  const rtexts = await roster.evaluateAll(b => b.map(x => x.textContent.trim().replace(/\s+/g, ' ')));
  c5.rosterBefore = rtexts;
  c5.deploy = [];
  for (const [prof, x, y] of [['Designer Striker', 14, 8], ['Designer Warden', 21, 3]]) {
    const i = rtexts.findIndex(t => t.includes(prof));
    if (i < 0) { c5.deploy.push(prof + ': no roster row'); continue; }
    if (!(await roster.nth(i).isVisible())) { c5.deploy.push(prof + ': roster row hidden'); continue; }
    await L.click(roster.nth(i)); await P.waitForTimeout(300);
    const arm = await gBtn(bp().locator('section[aria-label="Selected unit"] button', { hasText: /Arm placement/ }));
    const px = arm === 'pressed' ? await clickCell(x, y) : null;
    c5.deploy.push(`${prof}: arm ${arm}, click ${JSON.stringify(px)}`);
  }
  c5.rosterAfter = await roster.evaluateAll(b => b.map(x => x.textContent.trim().replace(/\s+/g, ' ')));
  const view = bp().locator('nav[aria-label="Battle setup views"] button', { hasText: /Rules & play/ });
  c5.rulesView = await gBtn(view);
  const cs2 = bp().locator('section[aria-label="Battle start"]');
  c5.checksOpen = await openSummaryIn(cs2, 'Checks and objective');
  c5.rules = {
    turn: await gOpt(cs2.locator('select[aria-label="Turn structure"]'), o => o.v === 'team'),
    attack: await gOpt(cs2.locator('select[aria-label="Attack mechanic"]'), o => o.t === 'Designer check'),
    health: await gOpt(cs2.locator('select[aria-label="Health stat"]'), o => o.t === 'Designer Vigour'),
    objective: await gOpt(cs2.locator('select[aria-label="Objective"]'), o => o.t === 'Objective'),
    points: await gFill(cs2.locator('input[aria-label="Points to win"]'), 1),
    seed: await gFill(cs2.locator('input[aria-label="Seed"]'), 7),
  };
  c5.rulesRead = await P.evaluate(() => { const s = document.querySelector('section[aria-label="Battle start"]'); if (!s) return null; return Object.fromEntries(['Turn structure', 'Attack mechanic', 'Hacking mechanic', 'Health stat', 'Armor stat', 'Movement stat', 'Objective', 'Points to win', 'Round limit', 'Damage', 'Seed'].map(l => { const e = s.querySelector(`[aria-label="${l}"]`); return [l, e ? (e.tagName === 'SELECT' ? e.selectedOptions[0]?.textContent : e.value) : null]; })); });
  c5.start = await gBtn(cs2.locator('button', { hasText: /^Start battle$/ })); await P.waitForTimeout(1500);
  c5.startMsgs = await P.evaluate(() => [...document.querySelectorAll('section[aria-label="Battle start"] [role="alert"], section[aria-label="Battle start"] [role="status"]')].map(p => p.textContent));
  const s = await bstate(); c5.live = { brand: s.brand, header: s.header, live: s.liveStatus, mode: s.scores?.[1], scores: s.scores?.[0], units: s.active?.options, active: s.active?.label };
});
L.observe(`Left the setup (${c5.left}). Teams before ${JSON.stringify(c5.teamsBefore)}; selected ${JSON.stringify(c5.teamsAfter)}; name ${c5.name}; Begin setup ${c5.begin} (${c5.brand}). Roster ${JSON.stringify(c5.rosterBefore)}; deploy ${JSON.stringify(c5.deploy)}; roster after ${JSON.stringify(c5.rosterAfter)}. Rules & play ${c5.rulesView}; Checks and objective opened ${c5.checksOpen}; ${JSON.stringify(c5.rules)};${c5.skipped ? ' SKIPPED: ' + c5.skipped : ''} read ${JSON.stringify(c5.rulesRead)}. Start battle ${c5.start} ${JSON.stringify(c5.startMsgs)}; ${JSON.stringify(c5.live)}.`);
if (c5.live?.brand !== 'LIVE BATTLE') return { stop: 'no live battle', c5 };

const c6 = {};
await L.step('Play: if Designer Blue has the turn, End turn; then Active unit Designer Striker and press Capture (moving to 14.5, 9.5 and capturing again if the first capture is refused); read the outcome', 'The battle reaches the custom victory', async () => {
  let s = await bstate(); c6.turn0 = s.liveStatus;
  if (/Designer Blue/.test((s.liveStatus ?? []).join(' '))) c6.endTurn = await press(endTurnBtn());
  s = await bstate(); c6.turn1 = s.liveStatus;
  const actSel = cc().locator('select[aria-label="Active unit"]');
  c6.actor = await gOpt(actSel, o => o.t.startsWith('Designer Striker'));
  c6.capture = await press(cbtn('Capture')); c6.after1 = await battleSummary(); c6.latest1 = await latestEvent();
  if (!/finished/.test((c6.after1.live ?? []).join(' '))) { c6.move = await moveTo(14.5, 9.5); c6.capture2 = await press(cbtn('Capture')); c6.after2 = await battleSummary(); c6.latest2 = await latestEvent(); }
});
L.observe(`Turn ${JSON.stringify(c6.turn0)}${c6.endTurn ? `; End turn ${c6.endTurn} -> ${JSON.stringify(c6.turn1)}` : ''}; actor ${c6.actor}; Capture ${c6.capture}: ${JSON.stringify(c6.after1)}; latest ${JSON.stringify(c6.latest1)}${c6.move ? `; move ${JSON.stringify(c6.move)}; Capture again ${c6.capture2}: ${JSON.stringify(c6.after2)}; latest ${JSON.stringify(c6.latest2)}` : ''}.`);

const c7 = {};
await L.step('Press Save; reload the page; Demos and saved battles > Load saved battle; read the battle', 'The finished custom battle survives save and reload', async () => {
  c7.r = await saveReloadLoad();
});
L.observe(`Save/reload/load ${JSON.stringify(c7.r)}.`);

const c8 = {};
await L.step('Back to board editor; read the editor board, the Structures and Objects panels, the content library and the saved mechanics', 'Return to the editor; the authored board and library content are intact', async () => {
  const back = P.locator('button', { hasText: /^Back to board editor$/ });
  for (let i = 0; i < await back.count(); i++) if (await back.nth(i).isVisible()) { await L.click(back.nth(i)); await P.waitForTimeout(1000); break; }
  c8.brand = await brand(); c8.board = await editorBoard();
  c8.readouts = await P.evaluate(() => document.querySelector('[aria-label="Board readouts"]')?.textContent ?? null);
  c8.backup = await P.evaluate(() => !!localStorage.getItem('nexus.battle.editor-backup.v1'));
  await h.ensurePanel('Structures panel'); await P.waitForTimeout(500);
  c8.structuresPanel = await P.evaluate(() => [...document.querySelectorAll('aside[id^="workspace-panel-"] button')].map(b => b.textContent.trim()).filter(t => /^On board|^Building 0/.test(t)));
  const doc = await lib(); const stat = doc.stats.find(s => s.name === 'Designer Vigour');
  c8.library = { stat: stat ? stat.name + ' ' + stat.min + '–' + stat.max : null, profiles: doc.profiles.filter(p => /^Designer /.test(p.name)).map(p => p.name + ' vigour ' + (stat ? p.stats[stat.id] : '?')), teams: doc.teams.filter(t => /^Designer /.test(t.name)).map(t => t.name + ' ' + (t.roster ?? []).map(r => (doc.profiles.find(p => p.id === r.profileId)?.name ?? r.profileId) + ' x' + r.quantity).join(', ')) };
  c8.mechanic = await P.evaluate(() => new Promise((resolve) => { const r = indexedDB.open('nexus.simulation.v1'); r.onsuccess = () => { const db = r.result; const q = db.transaction('mechanics').objectStore('mechanics').getAll(); q.onsuccess = () => { db.close(); const m = q.result.map(x => x.value ?? x).find(x => x.name === 'Designer check'); resolve(m ? m.name + ' ' + m.count + 'd' + m.sides + ' ' + m.mode + ' ' + m.goal + ' ' + m.target : null); }; }; }));
});
c8.intact = !!c8.board && c8.board.width === 24 && c8.board.depth === 24 && EXPECT.structures.every(id => c8.board.structures.some(s => s.startsWith(id))) && c8.board.structures.length === 2 && c8.board.markers.length === 1 && c8.board.markers[0].startsWith(EXPECT.marker);
L.observe(`Brand ${c8.brand}; editor board ${JSON.stringify(c8.board)} (matches the authored ids: ${c8.intact}); readouts "${c8.readouts}"; editor backup pending ${c8.backup}. Structures panel ${JSON.stringify(c8.structuresPanel)}. Library ${JSON.stringify(c8.library)}. Mechanic "${c8.mechanic}".`);

out.c4b = c4b; out.c5 = c5; out.c6 = c6; out.c7 = c7; out.c8 = c8;
out.diagnostics = L.active.errors;
out.interactions = L.active.interactions.map(x => ({ n: x.number, error: x.error ?? null }));
return out;
