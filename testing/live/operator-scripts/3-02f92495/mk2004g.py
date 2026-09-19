s = open('m2004f.mjs', encoding='utf8').read()
reps = [
    ("L.active.interactions.length !== 7) return { aborted: 'M20-04 not at interaction 7'",
     "L.active.interactions.length !== 8) return { aborted: 'M20-04 not at interaction 8'"),
    ("// M20-04 part B (continuation after interaction 7):",
     "// M20-04 part B retry (continuation after interaction 8, whose team clicks raced BattlePanel's async default selection and began a\n// Team Alpha setup; Start refused \"Place every model before starting the battle.\"). This run leaves that setup first, waits for the\n// team list, toggles teams one at a time re-reading aria-pressed, verifies the selection, and opens \"Checks and objective\".\n// Original header:"),
    ("await L.step('Battle panel: select only Designer Red and Designer Blue,",
     "await L.step('Back to board editor (leaving the Team Alpha setup begun in interaction 8); Battle panel: wait for the team list, select only Designer Red and Designer Blue,"),
    ("""  await h.ensurePanel('Battle panel'); await P.waitForTimeout(700);
  const teamBtns = bp().locator('.entity-list button');
  const teams = await teamBtns.evaluateAll(b => b.map(x => ({ t: x.textContent.trim(), p: x.getAttribute('aria-pressed') })));
  c5.teamsBefore = teams.map(x => x.t + (x.p === 'true' ? ' [on]' : ''));
  for (let i = 0; i < teams.length; i++) { const want = /^Designer (Red|Blue)\\d+ units?$/.test(teams[i].t); if (/\\d+ units?$/.test(teams[i].t) && (teams[i].p === 'true') !== want) { const b = teamBtns.nth(i); if (await b.isVisible()) { await L.click(b); await P.waitForTimeout(250); } } }
  c5.teamsAfter = (await teamBtns.evaluateAll(b => b.map(x => ({ t: x.textContent.trim(), p: x.getAttribute('aria-pressed') })))).filter(x => x.p === 'true').map(x => x.t);""",
     """  const back0 = P.locator('button', { hasText: /^Back to board editor$/ });
  for (let i = 0; i < await back0.count(); i++) if (await back0.nth(i).isVisible()) { await L.click(back0.nth(i)); await P.waitForTimeout(1000); break; }
  c5.left = await brand();
  await h.ensurePanel('Battle panel'); await P.waitForTimeout(700);
  const teamBtns = bp().locator('.entity-list button');
  const listTeams = () => teamBtns.evaluateAll(b => b.map(x => ({ t: x.textContent.trim(), p: x.getAttribute('aria-pressed') })).filter(x => /\\d+ units?/.test(x.t)));
  for (let i = 0; i < 20; i++) { if ((await listTeams()).some(x => x.t.startsWith('Designer Blue'))) break; await P.waitForTimeout(300); }
  await P.waitForTimeout(1500);
  c5.teamsBefore = (await listTeams()).map(x => x.t + (x.p === 'true' ? ' [on]' : ''));
  const sync = async () => { const texts = await teamBtns.evaluateAll(b => b.map(x => x.textContent.trim())); for (let i = 0; i < texts.length; i++) { if (!/\\d+ units?/.test(texts[i])) continue; const want = texts[i].startsWith('Designer Red') || texts[i].startsWith('Designer Blue'); const b = teamBtns.nth(i); const on = (await b.getAttribute('aria-pressed')) === 'true'; if (on !== want && await b.isVisible()) { await L.click(b); await P.waitForTimeout(300); } } };
  await sync();
  let sel = (await listTeams()).filter(x => x.p === 'true').map(x => x.t);
  if (!(sel.length === 2 && sel.every(t => t.startsWith('Designer ')))) { await P.waitForTimeout(1500); await sync(); sel = (await listTeams()).filter(x => x.p === 'true').map(x => x.t); }
  c5.teamsAfter = sel;
  if (!(sel.length === 2 && sel.every(t => t.startsWith('Designer ')))) { c5.skipped = 'team selection not verified'; return; }"""),
    ("""  const cs2 = bp().locator('section[aria-label="Battle start"]');
  c5.rules = {""",
     """  const cs2 = bp().locator('section[aria-label="Battle start"]');
  c5.checksOpen = await openSummaryIn(cs2, 'Checks and objective');
  c5.rules = {"""),
    ("L.observe(`Teams before ${JSON.stringify(c5.teamsBefore)};",
     "L.observe(`Left the setup (${c5.left}). Teams before ${JSON.stringify(c5.teamsBefore)};"),
    ("Rules & play ${c5.rulesView}; ${JSON.stringify(c5.rules)};",
     "Rules & play ${c5.rulesView}; Checks and objective opened ${c5.checksOpen}; ${JSON.stringify(c5.rules)};${c5.skipped ? ' SKIPPED: ' + c5.skipped : ''}"),
]
for a, b in reps:
    assert a in s, a[:80]
    s = s.replace(a, b, 1)
open('m2004g.mjs', 'w', encoding='utf8').write(s)
print('ok')
