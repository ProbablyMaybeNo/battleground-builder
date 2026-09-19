s = open('m1511.mjs', encoding='utf-8').read()
def rep(a, b):
    global s
    assert s.count(a) == 1, a[:70]
    s = s.replace(a, b)
rep("// M15-11 - Round limit and points to win (S2).", "// M15-11A - re-run of M15-11 (BLOCKED: hidden Capture button). Battle A resumes the M15-11 setup.\n// M15-11 - Round limit and points to win (S2).")
rep("L.startMission('M15-11');", "L.startMission('M15-11A');")
rep("const endTurn = async () =>", "const openTerrain = async () => { const s = cc().locator('summary', { hasText: /^Terrain and objective$/ }); if ((await s.count()) === 1 && !(await s.evaluate(e => e.parentElement.open))) { await L.click(s); await P.waitForTimeout(250); } };\nconst endTurn = async () =>")
# Battle A: resume instead of a fresh deployment
start = s.index("let r = await L.step('Recorded setup: begin a fresh")
end = s.index("if (A.misplaced?.length")
battleA = """let r = await L.step('Recorded setup: Back to board editor; "Resume current setup" (the M15-11 "QA Limit Battle" setup: QA Ranger #5 14.5,33.5, #6 12.5,33.5, #7 9.5,34.5, QA Ranger Copy 10.5,22.5, Team Bravo on y 25.5); Rules & play: Whole team, no armor, Damage 1, Round limit 2, no Objective, Points to win 1, Seed 7; Start battle', 'A small whole-team battle is live with Round limit 2', async () => {
  A.resumed = await resumeSetup(); if (!A.resumed) return;
  A.roster = await bp().evaluate(a => [...a.querySelectorAll('.deployment-roster button')].map(b => b.textContent.trim().replace(/\\s+/g, ' ')));
  const want = ['10.5, 25.5', '12.5, 25.5', '14.5, 25.5', '16.5, 25.5', '14.5, 33.5', '12.5, 33.5', '9.5, 34.5', '10.5, 22.5'];
  A.misplaced = A.roster.filter((t, i) => !t.includes('Placed · ' + want[i]));
  if (A.misplaced.length) return;
  A.start = await rulesAndStart({ objective: '', points: 1, roundLimit: 2 });
});
"""
s = s[:start] + battleA + s[end:]
rep("L.observe(`Roster ${JSON.stringify(A.roster)}.", "L.observe(`Resumed ${A.resumed}; roster ${JSON.stringify(A.roster)}.")
rep("""  await selectActive('^QA Ranger #7 ');
  const s0 = await snap();""", """  await selectActive('^QA Ranger #7 '); await openTerrain();
  const s0 = await snap();""")
rep("""  await selectActive('^QA Ranger #7 ');
  const cap = cc().locator('button', { hasText: /^Capture( \\d+ AP)?$/ }); C.capState""", """  await selectActive('^QA Ranger #7 '); await openTerrain();
  const cap = cc().locator('button', { hasText: /^Capture( \\d+ AP)?$/ }); C.capState""")
rep("""const cap = cc().locator('button', { hasText: /^Capture( \\d+ AP)?$/ }); B.capState = (await cap.isEnabled()) ? 'enabled' : 'disabled';""", """const cap = cc().locator('button', { hasText: /^Capture( \\d+ AP)?$/ }); B.capState = (await cap.isVisible()) ? ((await cap.isEnabled()) ? 'enabled' : 'disabled') : 'hidden';""")
rep("""C.capState = (await cap.isEnabled()) ? 'enabled' : 'disabled';""", """C.capState = (await cap.isVisible()) ? ((await cap.isEnabled()) ? 'enabled' : 'disabled') : 'hidden';""")
open('m1511a.mjs', 'w', encoding='utf-8').write(s)
print('ok')
