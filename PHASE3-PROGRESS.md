# Phase 3 progress

## Current status - September 14, 2026

**Batches 31-33 implemented and targeted acceptance verified.** The user authorized these three batches as one continuous job. See [combined review](BATCH31-33-REVIEW.md) for evidence, supported boundaries and two outstanding inspector screenshot comparisons in the broader suite. Phase 2 acceptance and Windows restart recovery remain complete.

| Batch | Delivery | Status |
| --- | --- | --- |
| 31 | Deterministic automated players | Implemented; targeted acceptance verified |
| 32 | Headless execution and durable records | Implemented; targeted acceptance verified |
| 33 | Repeatable simulation batches | Implemented; targeted acceptance verified |
| 34 | Explained replay | Planned |
| 35 | Controlled experiments, metrics and heatmaps | Planned |
| 36 | Full release acceptance | Planned, including visual-reference follow-up |

The delivery plan contains 34 jobs across six batches; 17 jobs in the first three batches are delivered. This is a scope count, not an estimate of remaining effort. Automated battle execution, saved batches and basic outcome counts are available. Full replay, comparative analysis and release acceptance are still to come. The canonical checkbox queue is [COMPLETION-BATCHES.md](COMPLETION-BATCHES.md).

## Historical September 8 checkpoint — superseded phase split

The Batch 10 checkpoint below is historical and no longer defines the active work queue.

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
