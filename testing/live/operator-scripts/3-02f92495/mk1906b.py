import re
BS = chr(92)
s = open('m1906a.mjs', encoding='utf8').read()
reps = [
    ("M19-06A: re-run of M19-06 (BLOCKED: selectOption on an assumed stat id)",
     "M19-06B: second re-run of M19-06 (M19-06 BLOCKED: assumed stat id; M19-06A BLOCKED: an escaped pattern lost its backslash)"),
    ("L.startMission('M19-06A');", "L.startMission('M19-06B');"),
    ("m.id === 'M19-06A')) return { aborted: 'M19-06A not registered' }", "m.id === 'M19-06B')) return { aborted: 'M19-06B not registered' }"),
    ("'^Move " + BS + "('", "'^Move '"),
]
for a, b in reps:
    assert a in s, a
    s = s.replace(a, b)
s = re.sub(r"(QA Exp [a-z -]+) A(['\"])", r"\1 B\2", s)
open('m1906b.mjs', 'w', encoding='utf8').write(s)
# Compile every pickLabel pattern the way the page will.
pats = re.findall(r"pickLabel\('[^']*', '([^']*)'\)", s)
print(sorted(set(pats)))
print(sorted(set(re.findall(r"QA Exp [a-z -]+ [AB]\b", s))))
