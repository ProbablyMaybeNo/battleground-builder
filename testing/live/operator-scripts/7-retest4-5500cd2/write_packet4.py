"""Write the round-3 retest results from the sealed ledger into the packet."""
import json, re, pathlib

LEDGER = pathlib.Path(r"D:/AI-Workstation/Battleground-builder-retest-5500cd2/test-results/live/2026-09-20T09-53-25-882Z/report.json")
PACKET = pathlib.Path(r"D:/AI-Workstation/Battleground builder/testing/live/RETEST-PACKET-2026-09-20-5500cd2.md")

d = json.load(open(LEDGER, encoding="utf8"))
ms = {m["id"]: m for b in d["batches"] for m in b["missions"]}
text = PACKET.read_text(encoding="utf8")

def result_block(m):
    lines = [f"- **Status:** {m['status']}", f"- **Result:** {m['notes']}"]
    for i, check in enumerate(m["checks"]):
        a = m["assessments"].get(str(i))
        lines.append(f"  - **Check {i + 1} ({a['status']}):** {a['observed']}" if a
                     else f"  - **Check {i + 1}:** not assessed (mission {m['status'].lower()}).")
    lines.append(f"  - Evidence: `2026-09-20T09-53-25-882Z/{m['id']}-*` ({len(m['interactions'])} recorded interactions).")
    if m.get("errorReview"):
        lines.append(f"  - Diagnostics: {m['errorReview']}")
    return "\n".join(lines)

for mid in [f"M25-{n:02d}" for n in range(1, 5)]:
    m = ms[mid]
    pattern = re.compile(r"(### " + mid + r" — .*?\n)- \*\*Status:\*\* NOT RUN\n- \*\*Result:\*\* —", re.S)
    assert pattern.search(text), mid
    text = pattern.sub(lambda mo: mo.group(1) + result_block(m).replace("\\", "\\\\"), text, count=1)


PACKET.write_text(text, encoding="utf8")
print("packet updated:", len(text), "chars")
