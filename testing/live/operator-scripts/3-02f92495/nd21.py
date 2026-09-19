p = r"C:/Users/Admin/Documents/Obsidian Vault/Agent/Daily/2026/09-September/2026-09-18.md"
s = open(p, encoding='utf8').read()
old = "and left the editor content intact. Next: B21."
assert old in s
s = s.replace(old, "and left the editor content intact. **B21 complete, so the whole campaign is complete** (`5be2e2a`, `0eeafaf`). There are 149 missions: **106 PASSED / 13 FAILED / 24 BLOCKED (all re-run) / 6 NOT RUN** (uncovered controls appended by the reconciliation). There are **15 confirmed defects (D1–D15)**. New in B21 is **D15**: without WebGL the workspace goes blank instead of showing its fallback. The packet ends with a Final report that includes the retest queue.")
s = s.rstrip('\n') + """

### B21: Responsive, accessibility, resilience and final report (complete)

| Mission | Result | What it proved |
| --- | --- | --- |
| M21-01 Responsive widths | PASSED | 8/8 panels reachable at 6 sizes. "Edit selection" at 1100 px and "Board info" at 900 px. S10: a resize resets the zoom. |
| M21-02 Accessibility | PASSED | 0 unnamed buttons and 0 unlabeled fields. Dialog focus trap and Esc return work. The empty-name alert is focused (raw text). Reduced motion stops the damping. |
| M21-03 Dense board | PASSED | 120×120 with 110 buildings: counts correct, no long tasks, 60 fps, and save/reload/export work. Campaign board restored. |
| M21-04 WebGL off | FAILED 🔴 D15 | The workspace goes blank with "Workspace ready". No "3D workspace could not start" and no Reload button. The rest of the UI works. |
| M21-05 Bridge down | PASSED | 503 gives a friendly message. An abort gives raw "Failed to fetch" (S11). The state stays unchanged, and the attack succeeds once the bridge is restored. |
| M21-06 Reconciliation | PASSED | 609 control names reconciled, 6 uncovered groups appended (M21-07…12), the FAILED/BLOCKED audit is clean, and the final report is written. |
"""
open(p, 'w', encoding='utf8').write(s)
print('ok')
