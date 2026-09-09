# Phase 3 progress

Phase 2 functional scope is accepted. Phase 3.0 has started with Batch 5 configurable activations. The original Phase 1 board and existing manual battle pipeline remain in use.

| Section | Status |
| --- | --- |
| 3.0 Configurable activations | Batch 5 accepted; implementation and verification recorded in BATCH5-REVIEW.md. |
| 3.0 Action economy | Batch 6 accepted for continuation. See BATCH6-REVIEW.md. |
| 3.0 Initiative-stat sequences | Batch 7 accepted for continuation. See BATCH7-REVIEW.md. |
| 3.0 Remaining tactical rules and scenarios | Batch 8 accepted; Batch 9 accepted; Batch 10 round resource recovery implemented and verified (BATCH10-REVIEW.md). Pending: shared team pools and additional recovery policies, pre-action interrupts, extended effects, area targeting, movement modes and scenarios. |
| 3.1 Automated players and batches | Not started. |
| 3.2 Replay and analysis | Not started. |
| 3.3 Full release verification | Not started. |

Batch 5 supports whole-team turns (including legacy saves), alternating individual models, and alternating squads. Unassigned models act individually in squad mode. Each activation is explicit; ending it forfeits unused actions. Teams without eligible models are skipped. The seeded team order restarts when all surviving models complete the round.

Status duration decreases once when its owning team has no activations left in that round, including when a casualty removes its last unactivated model. Objective capture is limited to once per activation in the new modes. These are explicit policies for this batch, not claims that every game timing system is supported.

Next approval checkpoint: Batch 10 review (BATCH10-REVIEW.md). Subsequent tactical sections will be implemented as bounded batches before automation.

Working priority: finish the remaining mechanics before the broader UI/UX refinement pass. Fix navigation blockers as they arise so the existing capabilities remain usable.
