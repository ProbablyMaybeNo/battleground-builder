s = open('m2004a.mjs', encoding='utf8').read()
head_end = s.index("const pre = await P.evaluate(")
helpers = s[s.index("const out = {};"):head_end]
body_start = s.index("// I2: two buildings by drag")
body = s[body_start:]
prefix = """// M20-04 part A2 (continuation, mission already active after interaction 1): interactions 2-4. The 24 x 24 board's mapping is
// ctx.vars.cal20 (interior on-canvas samples; the empty-board prompt hides stale readouts in Select mode). Build mode hides the
// prompt, so the target cells are re-verified by hover after the Building type is armed, and nothing is dragged unless all match.
if (!L.active || L.active.id !== 'M20-04' || L.active.interactions.length !== 1) return { aborted: 'M20-04 not at interaction 1', active: L.active?.id, n: L.active?.interactions?.length };
if (!ctx.vars.cal20) return { aborted: 'no cal20' };
const coords = await import('file:///C:/Users/Admin/AppData/Local/Temp/claude/D--AI-Workstation-Battleground-builder/02f92495-899e-49be-a155-e4fc77b77c8d/scratchpad/coords2.mjs?v=1402');
"""
verify = """  const readCell = async () => { const t = await P.evaluate(() => document.querySelector('.coordinates')?.textContent ?? ''); const m = t.match(/X\\s*(\\d+)\\s*Y\\s*(\\d+)/); return m ? [Number(m[1]), Number(m[2])] : null; };
  c2.verify = [];
  for (const [x, y] of [[3, 3], [7, 6], [15, 15], [19, 18], [10, 10]]) { const p = scr(x + 0.5, y + 0.5); await P.mouse.move(p.sx, p.sy, { steps: 4 }); await P.waitForTimeout(120); const got = await readCell(); c2.verify.push({ want: [x, y], got, ok: !!got && got[0] === x && got[1] === y }); }
  if (!c2.verify.every(v => v.ok) || c2.mode !== 'BUILD') { c2.skipped = 'mapping or mode not verified'; return; }
"""
anchor = "  await h.ensurePanelClosed('Structures panel'); await P.waitForTimeout(400);\n  c2.label1"
assert anchor in body
body = body.replace(anchor, "  await h.ensurePanelClosed('Structures panel'); await P.waitForTimeout(400);\n" + verify + "  c2.label1", 1)
obs_old = "L.observe(`Building type \"${c2.typeText}\" ${c2.type}; mode ${c2.mode}."
assert obs_old in body
body = body.replace(obs_old, "L.observe(`Building type \"${c2.typeText}\" ${c2.type}; mode ${c2.mode}; hover check ${JSON.stringify(c2.verify)}${c2.skipped ? ' SKIPPED: ' + c2.skipped : ''}.", 1)
stop = "\n// I3: stat, two profiles, two teams in the Library."
assert stop in body
body = body.replace(stop, "\nif (c2.skipped || (c2.board?.structures?.length ?? 0) < 2 || (c2.board?.markers?.length ?? 0) < 1) return { stop: 'board authoring incomplete', c2 };" + stop, 1)
body = body.replace("out.c1 = c1; out.c2 = c2;", "out.c2 = c2;")
open('m2004b.mjs', 'w', encoding='utf8').write(prefix + helpers + body)
print('ok', len(prefix + helpers + body))
