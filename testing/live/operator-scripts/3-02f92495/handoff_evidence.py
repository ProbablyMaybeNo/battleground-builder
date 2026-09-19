"""Build the D1-D15 bug folders' evidence from the sealed live run (read-only on the run folder)."""
import json, shutil, datetime, pathlib, re

RUN = pathlib.Path(r"D:/AI-Workstation/Battleground-builder-live-qa/test-results/live/2026-09-16T18-01-59-539Z")
BUGS = pathlib.Path(r"D:/AI-Workstation/Battleground builder/testing/bugs")
PDT = datetime.timezone(datetime.timedelta(hours=-7))

d = json.load(open(RUN / "report.json", encoding="utf8"))
ms = {m["id"]: m for b in d["batches"] for m in b["missions"]}

# defect -> (slug, mission, confirming interaction, [(mission, interaction, include_before)], extra files)
DEFECTS = {
    "D1": ("number-field-float-noise", "M12-01", 8, [("M12-01", 7, False), ("M12-01", 8, False)], []),
    "D2": ("form-error-clipped-by-nowrap", "M12-06", 8, [("M12-06", 4, False), ("M12-06", 8, False)], []),
    "D3": ("empty-click-selects-first-unit", "M14-03A", 4, [("M14-03A", 4, True)], []),
    "D4": ("pause-message-never-shown", "M14-04", 2, [("M14-04", 2, True), ("M14-04", 3, False)], []),
    "D5": ("deployment-accepts-unstartable-positions", "M14-05", 7, [("M14-05", 6, False), ("M14-05", 7, False)], []),
    "D6": ("milestone-actions-during-reaction", "M15-07", 9, [("M15-07", 3, False), ("M15-07", 9, True)], []),
    "D7": ("round-limit-ignored", "M15-11A", 2, [("M15-11A", 2, True)], []),
    "D8": ("objective-manual-dice-ignored", "M16-03", 7, [("M16-03", 4, False), ("M16-03", 5, False), ("M16-03", 6, False), ("M16-03", 7, False)], []),
    "D9": ("saved-system-breaks-other-setups", "M17-01A", 2, [("M17-01A", 2, False)], ["D9-saved-system-and-setup.json"]),
    "D10": ("mid-battle-reload-loses-editor-edits", "M17-03", 5, [("M17-03", 3, False), ("M17-03", 5, True)], []),
    "D11": ("flight-preview-accepts-occupied-destination", "M19-02", 4, [("M19-02", 4, False)], ["D11-seed13-run.json"]),
    "D12": ("variant-value-rewrites-input", "M19-06B", 4, [("M19-06B", 3, False), ("M19-06B", 4, False)], []),
    "D13": ("heatmap-trace-does-not-seek", "M19-07", 3, [("M19-07", 3, True)], []),
    "D14": ("experiment-export-exceeds-import-limit", "M19-07", 4, [("M19-07", 4, False)], []),
    "D15": ("no-webgl-fallback", "M21-04", 1, [], ["M21-04-webgl-off.png", "M21-04-webgl-off-panels.png"]),
}

def pdt(ts):
    return datetime.datetime.fromisoformat(ts.replace("Z", "+00:00")).astimezone(PDT)

index = {}
for dn, (slug, mid, confirm, shots, extras) in DEFECTS.items():
    m = ms[mid]
    at = next(i["at"] for i in m["interactions"] if i["number"] == confirm)
    t = pdt(at)
    folder = BUGS / f"BUG-{t:%Y%m%d-%H%M}-{dn}-{slug}"
    (folder / "screenshots").mkdir(parents=True, exist_ok=True)
    ledger = [f"# Recorded interactions — {dn} ({mid})\n",
              "Verbatim from the sealed run ledger `report.json` "
              "(`test-results/live/2026-09-16T18-01-59-539Z` in the frozen worktree). "
              "Times are UTC as recorded.\n"]
    for smid, n, before in shots:
        i = next(x for x in ms[smid]["interactions"] if x["number"] == n)
        for key in (["before"] if before else []) + ["after", "dom"]:
            if i.get(key):
                dest = folder / ("screenshots" if key != "dom" else "") / i[key]
                shutil.copy2(RUN / i[key], dest)
        ledger.append(f"\n## {smid} interaction {n} — {i['at']}\n")
        ledger.append(f"**Step:** {i['label']}\n")
        ledger.append(f"**Expected:** {i['expected']}\n")
        ledger.append(f"**Observed:** {i['observed']}\n")
        files = ", ".join(f"`{('screenshots/' if k != 'dom' else '')}{i[k]}`" for k in (["before"] if before else []) + ["after", "dom"] if i.get(k))
        ledger.append(f"**Files:** {files}\n")
    for e in extras:
        dest = folder / ("screenshots" if e.endswith(".png") else "") / e
        shutil.copy2(RUN / e, dest)
    if shots:
        (folder / "ledger.md").write_text("\n".join(ledger), encoding="utf8")
    errs = m["errors"] or []
    net = [e for e in errs if e["kind"] in ("network", "http")]
    con = [e for e in errs if e["kind"] not in ("network", "http")]
    head = f"# {dn} — diagnostics recorded by the harness during {mid}\n# Source: report.json missions[{mid}].errors (every diagnostic for the whole mission, not only the defect step)\n"
    (folder / "console.txt").write_text(head + ("".join(f"{e['at']}  {e['kind']}: {e['detail']}\n" for e in con) or f"No console or page diagnostics were recorded during {mid}.\n"), encoding="utf8")
    (folder / "network.txt").write_text(head + ("".join(f"{e['at']}  {e['kind']}: {e['detail']}\n" for e in net) or f"No failed requests and no HTTP responses >= 400 were recorded during {mid}.\n"), encoding="utf8")
    index[dn] = {"folder": folder.name, "found_pdt": f"{t:%Y-%m-%d %H:%M} PDT", "found_utc": at, "mission": mid,
                 "files": sorted(str(p.relative_to(folder)).replace("\\", "/") for p in folder.rglob("*") if p.is_file())}

# D15's console came from the separate fault browser; it lives in the interaction's observed text, not in errors.
d15 = BUGS / index["D15"]["folder"]
obs = next(i["observed"] for i in ms["M21-04"]["interactions"] if i["number"] == 1)
cons = re.search(r"Console errors/warnings (\[.*?\])\.", obs).group(1)
(d15 / "console.txt").write_text(
    "# D15 — console of the separate WebGL-disabled Chrome (M21-04 interaction 1)\n"
    "# Source: report.json missions[M21-04].interactions[0].observed. The fault browser was not the harness page,\n"
    "# so these lines are in the observation, not in missions[M21-04].errors.\n"
    + "".join(f"{line}\n" for line in json.loads(cons)), encoding="utf8")
(d15 / "ledger.md").write_text(
    "# Recorded interactions — D15 (M21-04)\n\nVerbatim from the sealed run ledger `report.json`. Times are UTC as recorded.\n"
    + "".join(f"\n## M21-04 interaction {i['number']} — {i['at']}\n\n**Step:** {i['label']}\n\n**Expected:** {i['expected']}\n\n**Observed:** {i['observed']}\n"
              for i in ms["M21-04"]["interactions"]), encoding="utf8")
index["D15"]["files"] = sorted(str(p.relative_to(d15)).replace("\\", "/") for p in d15.rglob("*") if p.is_file())

# Copy the full ledger next to the morning campaign's evidence, as the packet's "Evidence" row promised.
acc = pathlib.Path(r"D:/AI-Workstation/Battleground builder/testing/acceptance/2026-09-16-live")
acc.mkdir(parents=True, exist_ok=True)
shutil.copy2(RUN / "report.json", acc / "report.json")
print(json.dumps(index, indent=1))
