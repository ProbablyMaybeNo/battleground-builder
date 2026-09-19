p = r"C:/Users/Admin/Documents/Obsidian Vault/Agent/Daily/2026/09-September/2026-09-18.md"
s = open(p, encoding='utf8').read()
old = "M19-06 and M19-06A were BLOCKED by my own harness errors (an assumed option id, then a lost regex escape); M19-06B ran clean. Next: B20."
assert old in s
s = s.replace(old, "M19-06 and M19-06A were BLOCKED by my own harness errors (an assumed option id, then a lost regex escape); M19-06B ran clean. **B20 complete** (`bc15a68`), with all four end-to-end journeys PASSED and no new defects: the three reference games (load, manual plus automated play to a winner, save/reload, batch and replay) and a designer journey from a blank board. The designer journey built a new board, stat, profiles, teams and mechanic, won by objective capture, survived save/reload, and left the editor content intact. Next: B21.")
s = s.rstrip('\n') + """

### B20: End-to-end journeys (complete)

| Mission | Result | What it proved |
| --- | --- | --- |
| M20-01 Summed roll-over | PASSED | Rules inspectable. A manual attack, then automation to "Winner: Cyan" (128 steps). Save/reload/load exact. A 2-seed batch and a replay. |
| M20-02 Success pool | PASSED | A 5-die pool attack ("score 2, margin -1"). Automation won in 14 steps. Save/reload, batch and replay. |
| M20-03 Opposed roll-under | PASSED | The initiative queue. Opponent and actor rolls shown ("Opponent dice: 1" / "Seeded dice: 6"); the attack is the higher-wins opposed check (HOLD cleared). Amber won; save/reload, batch and replay. |
| M20-04 Designer journey | PASSED | A new 24×24 board, buildings, objective, stat, profiles, teams and mechanic, all through the UI. Capture victory (Points to win 1). Save/reload. Editor content intact. Observations: the health stat must allow 0, but this is only enforced at Start (raw message); raw team ids in the victory text. |

**Harness lessons:** Build mode builds with a right-button drag, and a left drag orbits the camera. The Battle panel resets the team selection asynchronously on mount. On small boards the coordinate readout clamps off-board and goes stale under the empty-board prompt, so calibrate from interior on-canvas samples.
"""
open(p, 'w', encoding='utf8').write(s)
print('ok')
