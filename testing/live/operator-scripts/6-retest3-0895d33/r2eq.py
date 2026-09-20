import json, shutil, pathlib
RUN = pathlib.Path(r"D:/AI-Workstation/Battleground-builder-retest-0895d33/test-results/live/2026-09-20T01-47-13-552Z")
BUGS = pathlib.Path(r"D:/AI-Workstation/Battleground builder/testing/bugs")
d = json.load(open(RUN / "report.json", encoding="utf8"))
ms = {m["id"]: m for b in d["batches"] for m in b["missions"]}
folder = BUGS / "BUG-20260920-0200-R2-stale-editor-backup-overwrites-newer-board"
(folder / "screenshots").mkdir(parents=True, exist_ok=True)
for s in ["M24-06-0008-after.png", "M24-06-0010-after.png", "M24-04A-0007-after.png"]:
    if (RUN / s).exists(): shutil.copy2(RUN / s, folder / "screenshots" / s)
out = ["# Round-3 retest interactions — R2 (run 2026-09-20T01-47-13-552Z, commit 0895d33)\n",
       "Verbatim from the sealed ledger `report.json`. Times are UTC as recorded.\n"]
for mid in ["M24-06", "M24-04A"]:
    m = ms[mid]
    out.append(f"\n## {mid} — {m['name']} — **{m['status']}**\n")
    out.append(f"**Outcome:** {m['notes']}\n")
    for i, c in enumerate(m["checks"]):
        a = m["assessments"].get(str(i))
        out.append(f"\n**Check {i+1} — {a['status'] if a else 'NOT ASSESSED'}:** {c}\n")
        if a: out.append(f"{a['observed']}\n")
    for it in m["interactions"]:
        out.append(f"\n### {mid} interaction {it['number']} — {it['at']}\n")
        out.append(f"**Step:** {it['label']}\n\n**Expected:** {it['expected']}\n\n**Observed:** {it.get('observed') or '(none)'}\n")
        if it.get("error"): out.append(f"**Action error:** {it['error'][:300]}\n")
(folder / "ledger.md").write_text("\n".join(out), encoding="utf8")
(folder / "console.txt").write_text("# R2 diagnostics (missions M24-06, M24-04A, commit 0895d33)\nOnly the known three.js THREE.Clock deprecation warning was logged.\n", encoding="utf8")
(folder / "network.txt").write_text("# R2 diagnostics (missions M24-06, M24-04A, commit 0895d33)\nNo failed requests and no HTTP responses >= 400 were recorded.\n", encoding="utf8")
print("R2 folder:", folder.name, sorted(p.name for p in folder.rglob("*") if p.is_file()))
