"""Write the retest results from the sealed ledger into the retest packet."""
import json, re, pathlib

LEDGER = pathlib.Path(r"D:/AI-Workstation/Battleground-builder-retest-6c5c475/test-results/live/2026-09-19T21-18-02-338Z/report.json")
PACKET = pathlib.Path(r"D:/AI-Workstation/Battleground builder/testing/live/RETEST-PACKET-2026-09-19-6c5c475.md")

d = json.load(open(LEDGER, encoding="utf8"))
ms = {m["id"]: m for b in d["batches"] for m in b["missions"]}
text = PACKET.read_text(encoding="utf8")

MARK = {"PASSED": "PASSED", "FAILED": "FAILED", "BLOCKED": "BLOCKED"}

def result_block(m):
    lines = [f"- **Status:** {MARK[m['status']]}", f"- **Result:** {m['notes']}"]
    for i, check in enumerate(m["checks"]):
        a = m["assessments"].get(str(i))
        if a:
            lines.append(f"  - **Check {i + 1} ({a['status']}):** {a['observed']}")
        else:
            lines.append(f"  - **Check {i + 1}:** not assessed (mission {m['status'].lower()}).")
    lines.append(f"  - Evidence: `2026-09-19T21-18-02-338Z/{m['id']}-*` ({len(m['interactions'])} recorded interactions).")
    if m.get("errorReview"):
        lines.append(f"  - Diagnostics: {m['errorReview']}")
    return "\n".join(lines)

# 1. Replace the NOT RUN status/result blocks for the packet's own missions.
for mid in [f"M22-{n:02d}" for n in range(1, 16)]:
    m = ms[mid]
    pattern = re.compile(r"(### " + mid + r" — .*?\n)- \*\*Status:\*\* NOT RUN\n- \*\*Result:\*\* —", re.S)
    assert pattern.search(text), mid
    text = pattern.sub(lambda mo: mo.group(1) + result_block(m).replace("\\", "\\\\"), text, count=1)

# 2. Append the re-runs and probe missions after their originals (or at the end of the batch).
def section(m, after_id):
    global text
    head = (f"\n### {m['id']} — {m['name']}\n"
            f"- **Tests:** {m.get('tests') or 'See the mission it re-runs.'}\n"
            f"- **Precondition:** {m['precondition']}\n"
            f"- **Checks:**\n" + "\n".join(f"  {i + 1}. {c}" for i, c in enumerate(m["checks"])) + "\n"
            + result_block(m) + "\n")
    anchor = re.search(r"### " + after_id + r" — .*?(?=\n### |\n---\n)", text, re.S)
    assert anchor, after_id
    text = text[:anchor.end()] + head + text[anchor.end():]

for mid, after in [("M22-01A", "M22-01"), ("M22-05A", "M22-05"), ("M22-13A", "M22-13"), ("M22-16", "M22-15"), ("M22-17", "M22-15")]:
    section(ms[mid], after)

PACKET.write_text(text, encoding="utf8")
print("packet updated:", len(text), "chars")
