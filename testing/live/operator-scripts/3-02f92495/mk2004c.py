s = open('m2004b.mjs', encoding='utf8').read()
reps = [
    ("L.active.interactions.length !== 1) return { aborted: 'M20-04 not at interaction 1'", "L.active.interactions.length !== 2) return { aborted: 'M20-04 not at interaction 2'"),
    ("const idx = texts.findIndex(t => /^Building\\b/.test(t));", "const idx = texts.findIndex(t => t.startsWith('Building'));"),
    ("const p = scr(x + 0.5, y + 0.5);", "const p = scr(x, y);"),
    ("c2.label1 = await drag([3.5, 3.5], [7.5, 6.5]);", "c2.label1 = await drag([3, 3], [7, 6]);"),
    ("c2.label2 = await drag([15.5, 15.5], [19.5, 18.5]);", "c2.label2 = await drag([15, 15], [19, 18]);"),
    ("c2.objLabel = await hold([10.5, 10.5]);", "c2.objLabel = await hold([10, 10]);"),
    ("const oi = ptexts.findIndex(t => /^Objective/.test(t));", "const oi = ptexts.findIndex(t => t.startsWith('Objective'));"),
    ("// M20-04 part A2 (continuation, mission already active after interaction 1): interactions 2-4.", "// M20-04 part A3 (continuation after interaction 2, whose type lookup missed \"Building3″ per floor\" and was skipped by the guard): build, library, mechanic.\n// screenFor already adds half an inch, so cells are passed as integers."),
]
for a, b in reps:
    assert a in s, a
    s = s.replace(a, b)
open('m2004c.mjs', 'w', encoding='utf8').write(s)
print('ok')
