# Batch 2 review — Dice and rule authoring

Status: implementation and verification complete; approved by the user. Batch 3 authorized.
Verified September 8, 2026.

## What is ready

- Reusable numeric dice checks with custom signed/zero faces, weighted duplicate faces, sum/highest/lowest/success pools, comparisons and opposed checks.
- Optional bounded rerolls/explosions, keep/drop, success cancellation and natural/total/margin critical classification.
- Ordered outcome rules: success/failure/critical/tie/always triggers, conditions, atomic resource costs, numeric add/set effects and named statuses.
- Explicit status stacking, priority and duration. Elapsed ticks advance after outcomes; expired statuses are reported.
- Independent actor/target sandbox values initialized from selected source base stats. These tests do not change deployed units, saved profiles or the board.
- Saved mechanics, captured weapon checks, immutable saved-run inputs, repeat/export, explained results and distributions of up to 2,000 checks.
- Four reference examples: summed roll-over, success pool, opposed and roll-under.

## Try it

1. Open the app and choose **Dice**. Enable **Advanced mechanics**, expand **Reference examples**, and load a reference.
2. Test it, inspect its roll breakdown, then run a distribution. Change the current settings and repeat the saved test: it uses its original inputs.
3. With unit profiles in the Library, choose acting/target units under **Unit stat bindings**. In **Sandbox state**, inspect or override their independent values.
4. Add an outcome rule. Choose a trigger, a resource cost and an add/set or status effect. Run it and inspect which rules applied or were skipped.
5. For a duration check, add a status lasting two ticks, then set elapsed ticks to one or two and inspect remaining/expired status output.
6. Save a mechanic and capture it in a weapon through Library > Equipment. Weapon checks are snapshots; editing the source mechanic does not rewrite them.

## Verification

- Production build passed; the existing large JavaScript bundle warning remains.
- 76 TypeScript tests and 13 Python tests passed, including legacy engine hash preservation, deterministic repeats, custom faces, ordered effects, atomic costs, expiry, limits and known probability comparisons.
- Full 34-test browser suite passed. After final fixes, all six affected existing browser workflows passed again, plus a new seventh check covering actor/target initialization and recovery from invalid opponent input: 35 distinct browser tests verified overall.
- Visually reviewed the compact 1024px rules/results panel and separately exercised a roll-under check and 1,000-trial distribution in a real browser with no reported page errors.
- Dense-board regression in the full run measured median 16.7ms and p95 16.8ms with 100 structures, 20 elements and 20 markers. The earlier slow measurement did not reproduce; this is a current measurement, not proof that performance is identical on all machines.

## Explicit boundaries

This is a dice/rule sandbox, not the playable battle loop. Movement, line of sight and interactive terrain execution belong to Batch 3; turns, attacks, armor/penetration execution, damage, victory and battle resume belong to Batch 4.

Rules use the available structured operations. Executable prose, follow-up check chains and reactive recursion are not implemented. Rerolls/explosions stop with an error when their authored limit is still exceeded, rather than returning a partial result. Custom faces use the advanced face-effect controls. Success-pool actor checks currently use at-least goals; independent opponent pools are available within opposed checks.

The original Phase 1 board and editor remain the only board. Phase 3 has not begun.
