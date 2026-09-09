# Batch 10 review — round-start resource recovery

Implemented on the existing board and battle pipeline; ready for the batch review checkpoint.

## Behavior
- Configure resource recovery in a separate window. Enable any existing non-health stat, choose recovery amount (integer 1–1000) and cap (within the stat bounds). Up to 16 unique recovery rules.
- Living deployed units recover once when rounds 2+ begin. Recovery adds only up to the cap and never lowers an above-cap value.
- No initial grant, extra team-turn/activation grant, pause/resume grant or recovery after the terminal round limit.
- Recovery precedes new AP grants and initiative snapshots. Event details record actual gains. Rules and live balances survive save/reload.
- Live resource readouts include recovery-only stats and configured policies. Legacy battles retain no automatic recovery.

## Verification
- 174 tests pass, including independent recovery acceptance across all four turn structures, caps, above-cap values, casualty exclusions, AP timing, save validation and terminal round limits.
- Production build passes (existing bundle-size warning only).
- Browser checks author the amount/cap at 1440 and 1024, verify no initial/team-turn recovery, exact once-per-round gains, cap enforcement and unchanged balances across pause/save/reload/resume.
- Authoring screenshot reviewed: verification/batch10-editor-1440.png. Live screenshots: verification/batch10-live-1440.png and verification/batch10-live-1024.png.

## Remaining scope
Shared team pools, recovery at other timings, health regeneration, manual recovery actions, pre-action interrupts, extended effects, area targeting, movement modes and scenarios remain later work. Broad UI/UX refinement remains after mechanics. Do not begin another batch without continuation approval.

Regression result: 12/12 browser cases passed across Batch 6–10 (AP, initiative, reactions, exits, costs and recovery).
