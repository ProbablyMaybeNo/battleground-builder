p = r"C:/Users/Admin/Documents/Obsidian Vault/Agent/Daily/2026/09-September/2026-09-18.md"
s = open(p, encoding='utf8').read()
old = "M18-04 was BLOCKED by an unguarded select of mine and re-run clean. Next: B19."
assert old in s
s = s.replace(old, "M18-04 was BLOCKED by an unguarded select of mine and re-run clean. **B19 complete** (`22b7d7c`), with four more confirmed defects. **D11:** the Flight preview accepts an occupied destination, so batch runs fail. **D12:** the experiment Variant value field rewrites partial or invalid numbers, so typed \"1e999\" saves 999 and \"-1\" becomes 1. **D13 (S6 confirmed):** heatmap trace buttons open the replay at action 0 instead of the listed action. **D14:** a 12-seed reproducible experiment exports as 68 MB of pretty-printed JSON, and the importer refuses it (\"Archive exceeds 50 MB.\"). M19-06 and M19-06A were BLOCKED by my own harness errors (an assumed option id, then a lost regex escape); M19-06B ran clean. Next: B20.")
s = s.rstrip('\n') + """

### B19: Simulation batches, replay and experiments (complete)

| Mission | Result | What it proved |
| --- | --- | --- |
| M19-01 Creating a batch | PASSED | The form validates and saves "QA Batch 1". |
| M19-02 Running and cancelling | PASSED 🔴 D11 | Runs, cancel and resume work, and runs stay frozen against board edits. The Flight preview accepts an occupied destination, so seed 13 failed. |
| M19-03 Persistence and recovery | PASSED | A mid-batch reload keeps the completed runs and waits for an explicit resume. A second tab gets "A simulation batch is running in another tab.". Finished runs are never re-run. |
| M19-04 Results and archives | PASSED | The summary matches the stored runs. Open run on board and back is safe. Export/import round-trips to a fresh origin; duplicate and malformed imports are refused (with technical messages). |
| M19-05 Replay dialog | PASSED | Every control steps correctly, and frames match the recorded decisions and checks exactly. Esc and Close leave the live battle untouched. The actor shows only as a profile name. |
| M19-06 / 06A / 06B Creating experiments | BLOCKED (mine) / BLOCKED (mine) / FAILED 🔴 D12 | Rule, unit-stat and weapon experiments save with frozen values. No-change and missing-profile/weapon attempts are refused. A non-finite entry is rewritten and saved (1e999 becomes 999). |
| M19-07 Runs and results | FAILED 🔴 D13 + D14 | Run, stop, resume and compare work (3 pairs / 9 excluded), and the heatmap selects work. Trace opens at action 0 (S6). The reproducible export can't be re-imported (68 MB against a 50 MB limit). |

**Harness lessons:** `nexus.battle.runtime.v1` is only the explicit battle save, not live state (corrected M19-05). Resolve select options by visible text in node, and never pass regex strings into the page.
"""
open(p, 'w', encoding='utf8').write(s)
print('ok')
