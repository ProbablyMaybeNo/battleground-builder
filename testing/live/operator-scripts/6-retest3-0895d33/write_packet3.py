"""Write the round-3 retest results from the sealed ledger into the packet."""
import json, re, pathlib

LEDGER = pathlib.Path(r"D:/AI-Workstation/Battleground-builder-retest-0895d33/test-results/live/2026-09-20T01-47-13-552Z/report.json")
PACKET = pathlib.Path(r"D:/AI-Workstation/Battleground builder/testing/live/RETEST-PACKET-2026-09-19-0895d33.md")

d = json.load(open(LEDGER, encoding="utf8"))
ms = {m["id"]: m for b in d["batches"] for m in b["missions"]}
text = PACKET.read_text(encoding="utf8")

def result_block(m):
    lines = [f"- **Status:** {m['status']}", f"- **Result:** {m['notes']}"]
    for i, check in enumerate(m["checks"]):
        a = m["assessments"].get(str(i))
        lines.append(f"  - **Check {i + 1} ({a['status']}):** {a['observed']}" if a
                     else f"  - **Check {i + 1}:** not assessed (mission {m['status'].lower()}).")
    lines.append(f"  - Evidence: `2026-09-20T01-47-13-552Z/{m['id']}-*` ({len(m['interactions'])} recorded interactions).")
    if m.get("errorReview"):
        lines.append(f"  - Diagnostics: {m['errorReview']}")
    return "\n".join(lines)

for mid in [f"M24-{n:02d}" for n in range(1, 6)]:
    m = ms[mid]
    pattern = re.compile(r"(### " + mid + r" — .*?\n)- \*\*Status:\*\* NOT RUN\n- \*\*Result:\*\* —", re.S)
    assert pattern.search(text), mid
    text = pattern.sub(lambda mo: mo.group(1) + result_block(m).replace("\\", "\\\\"), text, count=1)

for mid, after in [("M24-04A", "M24-04"), ("M24-04B", "M24-04A"), ("M24-06", "M24-05")]:
    m = ms[mid]
    checks = "\n".join(f"  {i + 1}. {c}" for i, c in enumerate(m["checks"]))
    head = ("\n### " + m["id"] + " — " + m["name"] + "\n"
            "- **Tests:** " + (m.get("tests") or "See the mission it re-runs.") + "\n"
            "- **Precondition:** " + m["precondition"] + "\n"
            "- **Checks:**\n" + checks + "\n" + result_block(m) + "\n")
    anchor = re.search(r"### " + after + r" — .*?(?=\n### |\n---\n)", text, re.S)
    assert anchor, after
    text = text[:anchor.end()] + head + text[anchor.end():]

PACKET.write_text(text, encoding="utf8")
print("packet updated:", len(text), "chars")
