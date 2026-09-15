# Automated checks during live acceptance

Source: 7ec20c3a4a4b33eea08314df250cca402f60d855 (Testing).

- Build: passed before live run.
- npm test: 55 files, 425 tests passed (49.59 seconds).
- python -m unittest discover -s simulation -p test_*.py: 16 passed.
- Original e2e run: stopped after discovering tracked verification/ outputs were overwritten; live source guard stopped the active mission. Generated files archived in ../automated-2026-09-15/tracked-output and only those generated changes restored.
- Full e2e run from an unchanged git-archive copy: 132 passed, 1 failed, 133 total (8.3 minutes), Chrome, one worker, dev server 127.0.0.1:5174. Source copy is test-results/regression-copy. Outputs are regression-copy/test-results/automated.
- Failure: phase2-acceptance.spec.ts:141 sustained 50-unit movement. Maximum long task 215ms exceeds 200ms budget. Twenty actions and exact final saved position passed. Screenshot, trace and sustained-input.json retained.
- Timing caveat: visible live acceptance Chrome was running concurrently. Performance failure is preserved; contention remains an unresolved confounder. No threshold or reference was changed.

Automated results do not replace live mission coverage.

Independent QA suite: 25 passed (50.4 seconds), run directly with testing/playwright.config.ts from the isolated copy, with no messaging runner invoked.
