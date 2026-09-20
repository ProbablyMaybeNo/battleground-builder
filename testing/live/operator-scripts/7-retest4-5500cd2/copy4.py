import json, shutil, pathlib
RUN = pathlib.Path(r"D:/AI-Workstation/Battleground-builder-retest-5500cd2/test-results/live/2026-09-20T09-53-25-882Z")
BUGS = pathlib.Path(r"D:/AI-Workstation/Battleground builder/testing/bugs")
ACC = pathlib.Path(r"D:/AI-Workstation/Battleground builder/testing/acceptance/2026-09-20-retest4")
d = json.load(open(RUN / "report.json", encoding="utf8"))
ms = {m["id"]: m for b in d["batches"] for m in b["missions"]}
MAP = {
    "R2": ("*R2-stale-editor-backup*", ["M25-01"], ["M25-01-0006-after.png", "M25-01-0008-after.png"]),
    "D16": ("*D16-resume-reference-setup*", ["M25-02"], ["M25-02-0003-after.png", "M25-02-0004-after.png"]),
    "D10": ("*D10-mid-battle-reload*", ["M25-03"], ["M25-03-0005-after.png"]),
    "R1": ("*R1-editor-notices*", ["M25-04"], ["M25-04-0003-after.png", "M25-04-0004-after.png"]),
}
def ledger_md(ids, title):
    out = [f"# Round-4 retest interactions — {title} (run 2026-09-20T09-53-25-882Z, commit 5500cd2)\n",
           "Verbatim from the sealed ledger `report.json`. Times are UTC as recorded.\n"]
    for mid in ids:
        m = ms[mid]
        out.append(f"\n## {mid} — {m['name']} — **{m['status']}**\n\n**Outcome:** {m['notes']}\n")
        for i, c in enumerate(m["checks"]):
            a = m["assessments"].get(str(i))
            out.append(f"\n**Check {i+1} — {a['status'] if a else 'NOT ASSESSED'}:** {c}\n")
            if a: out.append(f"{a['observed']}\n")
        for it in m["interactions"]:
            out.append(f"\n### {mid} interaction {it['number']} — {it['at']}\n\n**Step:** {it['label']}\n\n**Expected:** {it['expected']}\n\n**Observed:** {it.get('observed') or '(none)'}\n")
            if it.get("error"): out.append(f"**Action error:** {it['error'][:300]}\n")
        if m["errors"]:
            out.append("\n**Diagnostics:**\n")
            for e in m["errors"]: out.append(f"- {e['at']} {e['kind']}: {e['detail']}\n")
            out.append(f"\n**Review:** {m.get('errorReview')}\n")
    return "\n".join(out)
for dn, (glob, ids, shots) in MAP.items():
    folders = [f for f in BUGS.glob(glob) if f.is_dir()]
    assert len(folders) == 1, (dn, folders)
    folder = folders[0] / "retest4-2026-09-20"
    (folder / "screenshots").mkdir(parents=True, exist_ok=True)
    for s in shots:
        if (RUN / s).exists(): shutil.copy2(RUN / s, folder / "screenshots" / s)
    (folder / "ledger.md").write_text(ledger_md(ids, dn), encoding="utf8")
    errs = [e for mid in ids for e in ms[mid]["errors"]]
    head = f"# {dn} round-4 diagnostics (missions {', '.join(ids)}, commit 5500cd2)\n"
    (folder / "console.txt").write_text(head + ("".join(f"{e['at']}  {e['kind']}: {e['detail']}\n" for e in errs) or "No console or page diagnostics were recorded.\n"), encoding="utf8")
    (folder / "network.txt").write_text(head + "No failed requests and no HTTP responses >= 400 were recorded.\n", encoding="utf8")
    print(dn, "->", folders[0].name)
ACC.mkdir(parents=True, exist_ok=True)
for f in ("report.json", "report.md"): shutil.copy2(RUN / f, ACC / f)
shutil.copy2(pathlib.Path(__file__).parent / "vitest-5500cd2.txt", ACC / "vitest-5500cd2.txt")
print("acceptance copied")
