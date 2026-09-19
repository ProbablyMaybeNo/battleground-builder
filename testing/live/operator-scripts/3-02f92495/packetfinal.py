p = r"D:/AI-Workstation/Battleground builder/testing/live/MISSION-PACKET-2026-09-15.md"
s = open(p, encoding='utf8').read()
reps = [
("""  1. "Nexus home" returns to the editor home without losing work
- **Status:** NOT RUN
- **Result:** —""",
"""  1. "Nexus home" returns to the editor home without losing work
- **Status:** FAILED — ✅ CLEARED (plan mismatch)
- **Result:** "Nexus home" is `<a href="#">` (tabIndex 0) whose click handler only prevents default (`App.tsx`).
  - In the live battle, a click and then focus plus Enter changed nothing: URL, "LIVE BATTLE", "BATTLE / ROUND 1", "Full event log / 2", the open panel and the board were all unchanged. Only focus moved to the link.
  - In the editor it also changed nothing. So it doesn't return to the editor, and no work is lost.
  - ⚠️ HOLD → ✅ CLEARED: nothing in the app or docs promises a home action. The expectation was my inference from the label when M21-06 appended this mission.

  **Observation (product decision):** a focusable link announced as "Nexus home" that does nothing may mislead keyboard and screen-reader users.

  No diagnostics. Evidence: `2026-09-16T18-01-59-539Z/M21-12-*`."""),
("- **M21-07 … M21-12** appended and NOT RUN (the retest queue).",
"""- **M21-07** P (legacy area weapon template).
- **M21-08** P (spatial sub-options, including terrain stacking on a purpose-built overlap).
- **M21-09** P (setup import and malformed refusal, Review rules, the empty-library guide).
- **M21-10** P (authoring detail views via exported draft; Remove rule; Elapsed ticks).
- **M21-11** P (reaction manual dice; equipment instance).
- **M21-12** F, ✅ CLEARED as a plan mismatch (the "Nexus home" link is a deliberate no-op).
- No new defects in M21-07…12. **Coverage note:** M21-06's name-matching missed that M14-04 (setup import) and M16-09 (equipment instances) had already exercised two of those controls."""),
("| **106** | **13** | **24** | **6** |", "| **111** | **14** | **24** | **0** |"),
("- **FAILED:** 10 carry confirmed app defects. The other 3 (M11-02, M13-05, M14-02) were ✅ CLEARED as plan mismatches.",
 "- **FAILED:** 10 carry confirmed app defects. The other 4 (M11-02, M13-05, M14-02, M21-12) were ✅ CLEARED as plan mismatches."),
("- **NOT RUN:** the six uncovered-control missions appended by M21-06.",
 "- **NOT RUN:** none. The six uncovered-control missions appended by M21-06 (M21-07…12) were run on 2026-09-19."),
("2. M21-07 … M21-12, the uncovered controls.\n", ""),
("""   - disabled controls without reasons.""",
"""   - disabled controls without reasons;
   - reaction attack events print no dice;
   - the authored interrupt names its responder only by profile;
   - imported setups are all named "Imported battle";
   - the no-op "Nexus home" link."""),
]
for a, b in reps:
    assert a in s, a[:60]
    s = s.replace(a, b, 1)
s = s.replace("3. Product decisions (observations, not defects):", "2. Product decisions (observations, not defects):", 1)
import re
old_outcome = re.search(r"\*\*Outcome:\*\* the campaign finished on 2026-09-19 \(UTC\)\..*?\n", s).group(0)
s = s.replace(old_outcome, "**Outcome:** the campaign finished on 2026-09-19 (UTC). There are 149 missions, counting re-runs and the six uncovered-control missions appended by the reconciliation (all run): **111 PASSED / 14 FAILED / 24 BLOCKED (all re-run) / 0 NOT RUN**, with **15 confirmed defects (D1–D15)**. See **Final report** at the end.\n", 1)
open(p, 'w', encoding='utf8').write(s)
print('ok')
