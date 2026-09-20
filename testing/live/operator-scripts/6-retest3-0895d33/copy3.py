"""Copy round-2 retest evidence into the QA-owned bug folders and acceptance folder."""
import json, shutil, pathlib

RUN = pathlib.Path(r"D:/AI-Workstation/Battleground-builder-retest-0895d33/test-results/live/2026-09-20T01-47-13-552Z")
REPO = pathlib.Path(r"D:/AI-Workstation/Battleground builder/testing")
BUGS = REPO / "bugs"
ACC = REPO / "acceptance" / "2026-09-20-retest3"
d = json.load(open(RUN / "report.json", encoding="utf8"))
ms = {m["id"]: m for b in d["batches"] for m in b["missions"]}

MAP = {
    "D3": ("*D3-empty-click*", ["M24-01"], ["M24-01-0003-after.png", "M24-01-0008-after.png"]),
    "D4": ("*D4-pause-message*", ["M24-02"], ["M24-02-0001-after.png"]),
    "R1": ("*R1-editor-notices*", ["M24-03"], ["M24-03-0004-after.png", "M24-03-0008-after.png"]),
    "D16": ("*D16-resume-reference-setup*", ["M24-04", "M24-04A", "M24-04B"], ["M24-04B-0004-after.png", "M24-04B-0005-after.png"]),
    "D10": ("*D10-mid-battle-reload*", ["M24-05"], ["M24-05-0005-after.png"]),
}

def ledger_md(ids, title):
    out = [f"# Round-2 retest interactions — {title} (run 2026-09-20T01-47-13-552Z, commit 0895d33)\n",
           "Verbatim from the sealed ledger `report.json`. Times are UTC as recorded.\n"]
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
                out.append(f"**Action error:** {it['error'][:300]}\n")
        if m["errors"]:
            out.append("\n**Diagnostics:**\n")
            for e in m["errors"]:
                out.append(f"- {e['at']} {e['kind']}: {e['detail']}\n")
            out.append(f"\n**Review:** {m.get('errorReview')}\n")
    return "\n".join(out)

for dn, (glob, ids, shots) in MAP.items():
    folders = [f for f in BUGS.glob(glob) if f.is_dir()]
    assert len(folders) == 1, (dn, folders)
    folder = folders[0] / "retest3-2026-09-20"
    (folder / "screenshots").mkdir(parents=True, exist_ok=True)
    for s in shots:
        if (RUN / s).exists():
            shutil.copy2(RUN / s, folder / "screenshots" / s)
    (folder / "ledger.md").write_text(ledger_md(ids, dn), encoding="utf8")
    errs = [e for mid in ids for e in ms[mid]["errors"]]
    con = [e for e in errs if e["kind"] not in ("network", "http")]
    net = [e for e in errs if e["kind"] in ("network", "http")]
    head = f"# {dn} round-2 retest diagnostics (missions {', '.join(ids)}, commit 0895d33)\n"
    (folder / "console.txt").write_text(head + ("".join(f"{e['at']}  {e['kind']}: {e['detail']}\n" for e in con) or "No console or page diagnostics were recorded.\n"), encoding="utf8")
    (folder / "network.txt").write_text(head + ("".join(f"{e['at']}  {e['kind']}: {e['detail']}\n" for e in net) or "No failed requests and no HTTP responses >= 400 were recorded.\n"), encoding="utf8")
    print(dn, "->", folders[0].name)

ACC.mkdir(parents=True, exist_ok=True)
shutil.copy2(RUN / "report.json", ACC / "report.json")
shutil.copy2(RUN / "report.md", ACC / "report.md")
S = pathlib.Path(r"C:/Users/Admin/AppData/Local/Temp/claude/D--AI-Workstation-Battleground-builder/02f92495-899e-49be-a155-e4fc77b77c8d/scratchpad/retest3")
shutil.copy2(S / "vitest-0895d33.txt", ACC / "vitest-0895d33.txt")
print("acceptance copied")
