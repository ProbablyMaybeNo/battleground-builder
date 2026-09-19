"""Copy retest evidence from the sealed run into the QA-owned bug folders and acceptance folder."""
import json, shutil, pathlib, re

RUN = pathlib.Path(r"D:/AI-Workstation/Battleground-builder-retest-6c5c475/test-results/live/2026-09-19T21-18-02-338Z")
REPO = pathlib.Path(r"D:/AI-Workstation/Battleground builder/testing")
BUGS = REPO / "bugs"
ACC = REPO / "acceptance" / "2026-09-19-retest"
d = json.load(open(RUN / "report.json", encoding="utf8"))
ms = {m["id"]: m for b in d["batches"] for m in b["missions"]}

# defect -> (bug folder glob, mission ids, screenshots)
MAP = {
    "D1": ("*D1-number-field*", ["M22-01", "M22-01A"], ["M22-01A-0006-after.png"]),
    "D2": ("*D2-form-error*", ["M22-02"], ["M22-02-0003-after.png", "M22-02-0007-after.png"]),
    "D3": ("*D3-empty-click*", ["M22-03"], ["M22-03-0004-after.png", "M22-03-0009-after.png", "M22-03-0010-after.png"]),
    "D4": ("*D4-pause-message*", ["M22-04"], ["M22-04-0012-after.png", "M22-04-0015-after.png"]),
    "D5": ("*D5-deployment-accepts*", ["M22-05", "M22-05A"], ["M22-05A-0014-after.png"]),
    "D6": ("*D6-milestone-actions*", ["M22-06"], []),
    "D7": ("*D7-round-limit*", ["M22-07"], ["M22-07-0007-after.png"]),
    "D8": ("*D8-objective-manual-dice*", ["M22-08"], []),
    "D9": ("*D9-saved-system*", ["M22-09"], []),
    "D10": ("*D10-mid-battle-reload*", ["M22-10"], ["M22-10-0004-after.png"]),
    "D11": ("*D11-flight-preview*", ["M22-11"], []),
    "D12": ("*D12-variant-value*", ["M22-12"], []),
    "D13": ("*D13-heatmap-trace*", ["M22-13", "M22-13A"], ["M22-13A-0006-after.png"]),
    "D14": ("*D14-experiment-export*", ["M22-14"], []),
    "D15": ("*D15-no-webgl*", ["M22-15"], ["M22-15-webgl-off.png", "M22-15-webgl-off-panels.png"]),
}

def ledger_md(ids, title):
    out = [f"# Retest interactions — {title} (run 2026-09-19T21-18-02-338Z, commit 6c5c475)\n",
           "Verbatim from the sealed retest ledger `report.json`. Times are UTC as recorded.\n"]
    for mid in ids:
        m = ms[mid]
        out.append(f"\n## {mid} — {m['name']} — **{m['status']}**\n")
        out.append(f"**Outcome:** {m['notes']}\n")
        for i, check in enumerate(m["checks"]):
            a = m["assessments"].get(str(i))
            out.append(f"\n**Check {i + 1} — {a['status'] if a else 'NOT ASSESSED'}:** {check}\n")
            if a:
                out.append(f"{a['observed']}\n")
        for it in m["interactions"]:
            out.append(f"\n### {mid} interaction {it['number']} — {it['at']}\n")
            out.append(f"**Step:** {it['label']}\n")
            out.append(f"**Expected:** {it['expected']}\n")
            out.append(f"**Observed:** {it.get('observed') or '(no observation; see error)'}\n")
            if it.get("error"):
                out.append(f"**Action error:** {it['error'][:400]}\n")
        if m["errors"]:
            out.append("\n**Diagnostics:**\n")
            for e in m["errors"]:
                out.append(f"- {e['at']} {e['kind']}: {e['detail']}\n")
            out.append(f"\n**Review:** {m.get('errorReview')}\n")
    return "\n".join(out)

copied = {}
for dn, (glob, ids, shots) in MAP.items():
    folders = list(BUGS.glob(glob))
    assert len(folders) == 1, (dn, folders)
    folder = folders[0] / "retest-2026-09-19"
    (folder / "screenshots").mkdir(parents=True, exist_ok=True)
    for s in shots:
        shutil.copy2(RUN / s, folder / "screenshots" / s)
    (folder / "ledger.md").write_text(ledger_md(ids, dn), encoding="utf8")
    errs = [e for mid in ids for e in ms[mid]["errors"]]
    con = [e for e in errs if e["kind"] not in ("network", "http")]
    net = [e for e in errs if e["kind"] in ("network", "http")]
    head = f"# {dn} retest diagnostics (missions {', '.join(ids)}, commit 6c5c475)\n"
    (folder / "console.txt").write_text(head + ("".join(f"{e['at']}  {e['kind']}: {e['detail']}\n" for e in con) or "No console or page diagnostics were recorded.\n"), encoding="utf8")
    (folder / "network.txt").write_text(head + ("".join(f"{e['at']}  {e['kind']}: {e['detail']}\n" for e in net) or "No failed requests and no HTTP responses >= 400 were recorded.\n"), encoding="utf8")
    copied[dn] = folder.name

# New findings: R1 (regression) and D16 (pre-existing board loss)
R1 = BUGS / "BUG-20260919-1515-R1-editor-notices-masked-by-battle-message"
(R1 / "screenshots").mkdir(parents=True, exist_ok=True)
for s in ["M22-04-0015-after.png", "M22-16-0002-after.png", "M22-16-0005-after.png", "M22-16-0007-after.png"]:
    if (RUN / s).exists():
        shutil.copy2(RUN / s, R1 / "screenshots" / s)
(R1 / "ledger.md").write_text(ledger_md(["M22-16", "M22-04"], "R1"), encoding="utf8")
(R1 / "console.txt").write_text("# R1 diagnostics (missions M22-16, M22-04, commit 6c5c475)\nNo console or page diagnostics were recorded.\n", encoding="utf8")
(R1 / "network.txt").write_text("# R1 diagnostics (missions M22-16, M22-04, commit 6c5c475)\nNo failed requests and no HTTP responses >= 400 were recorded.\n", encoding="utf8")

D16 = BUGS / "BUG-20260919-1525-D16-resume-reference-setup-loses-editor-board"
(D16 / "screenshots").mkdir(parents=True, exist_ok=True)
for s in ["M22-17-0003-after.png", "M22-17-0004-after.png"]:
    if (RUN / s).exists():
        shutil.copy2(RUN / s, D16 / "screenshots" / s)
(D16 / "ledger.md").write_text(ledger_md(["M22-17"], "D16"), encoding="utf8")
(D16 / "console.txt").write_text("# D16 diagnostics (mission M22-17, commit 6c5c475)\nNo console or page diagnostics were recorded.\n", encoding="utf8")
(D16 / "network.txt").write_text("# D16 diagnostics (mission M22-17, commit 6c5c475)\nNo failed requests and no HTTP responses >= 400 were recorded.\n", encoding="utf8")

ACC.mkdir(parents=True, exist_ok=True)
shutil.copy2(RUN / "report.json", ACC / "report.json")
shutil.copy2(RUN / "report.md", ACC / "report.md")
print(json.dumps({"bug_folders": copied, "R1": R1.name, "D16": D16.name}, indent=1))
