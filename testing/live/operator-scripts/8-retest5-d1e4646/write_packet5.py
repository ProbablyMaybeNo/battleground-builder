"""Write the round-5 retest results from the sealed ledger into the packet."""
import json, re, pathlib

LEDGER = pathlib.Path(r"D:/AI-Workstation/Battleground-builder-retest-d1e4646/test-results/live/2026-09-20T18-19-30-791Z/report.json")
PACKET = pathlib.Path(r"D:/AI-Workstation/Battleground builder/testing/live/RETEST-PACKET-2026-09-20-d1e4646.md")

d = json.load(open(LEDGER, encoding="utf8"))
ms = {m["id"]: m for b in d["batches"] for m in b["missions"]}
text = PACKET.read_text(encoding="utf8")

def result_block(m):
    lines = [f"- **Status:** {m['status']}", f"- **Result:** {m['notes']}"]
    for i, check in enumerate(m["checks"]):
        a = m["assessments"].get(str(i))
        lines.append(f"  - **Check {i + 1} ({a['status']}):** {a['observed']}" if a
                     else f"  - **Check {i + 1}:** not assessed (mission {m['status'].lower()}).")
    lines.append(f"  - Evidence: `2026-09-20T18-19-30-791Z/{m['id']}-*` ({len(m['interactions'])} recorded interactions).")
    if m.get("errorReview"):
        lines.append(f"  - Diagnostics: {m['errorReview']}")
    return "\n".join(lines)

for mid in [f"M26-{n:02d}" for n in range(1, 5)]:
    m = ms[mid]
    pattern = re.compile(r"(### " + mid + r" — .*?\n)- \*\*Status:\*\* NOT RUN\n- \*\*Result:\*\* —", re.S)
    assert pattern.search(text), mid
    text = pattern.sub(lambda mo: mo.group(1) + result_block(m).replace("\\", "\\\\"), text, count=1)

REPORT = """## Retest report

**All four missions PASSED. D16 is fixed, and it is fixed without reopening R2 — the seesaw is over.**

| # | Verdict | Mission | Evidence |
| --- | --- | --- | --- |
| **D16** | ✅ **fixed** | M26-01 | Leaving a resumed reference setup restores the user board into the editor immediately and clears the backup; a reload changes nothing |
| **R2** | ✅ stays fixed | M26-02 | The six-step reproduction preserves the newer board B2; every exit left the backup key absent |
| **D10** | ✅ guard passed | M26-03 | Mid-battle reload, after-reload edit and the normal round trip all restore the board byte-identically |
| **R1** | ✅ guard passed | M26-04 | Save, refused-build, setup-exit and battle-exit notices all specific; core tier 22/22 |

The decisive observation is M26-02 interaction 5 and M26-01 interaction 4, which are the same moment in two missions:
leaving a resumed setup now **restores the board and then clears the key**, so both properties hold at once.

| Commit | Backup after leaving a setup | R2 (stale overwrite) | D16 (user board preserved) |
| --- | --- | --- | --- |
| `0895d33` | kept | 🔴 restored later over newer work | ✅ recoverable, but only after a reload |
| `5500cd2` | cleared | ✅ fixed | 🔴 board dropped, unrecoverable |
| `d1e4646` | restored, then cleared | ✅ fixed | ✅ restored immediately, no reload needed |

Automated suites on this commit: Vitest **426 passed** (55 files), Python **16 passed**, QA core tier **22/22**
(`testing/reports/RUN-0015-d1e4646.md`).

No console errors were recorded in any mission. The only diagnostics were four `THREE.Clock` deprecation warnings from
three.js on battle loads and page reloads — a library deprecation, not application errors.

**Nothing from the live acceptance campaign remains open.**
"""
text = text.replace("## Retest report\n\nNot written yet.", REPORT.rstrip())
PACKET.write_text(text, encoding="utf8")
print("packet updated:", len(text), "chars")
