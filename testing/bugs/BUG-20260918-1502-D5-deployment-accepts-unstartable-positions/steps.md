# Minimal reproduction — BUG-20260918-1502 (D5)

**Repro rate:** Water: 1/1 refusal, plus the move-to-open-ground control. Wall clearance: 1/1 (M15-08A). The formal 3× repeat required by the QA process is
**outstanding** unless stated otherwise above.

## Setup

A two-team setup on a board with a water feature (the campaign board's river at y ≈ 5.5).

## Steps

1. Deploy one unit on a water cell (e.g. 15.5, 5.5). The ghost says CLICK TO DEPLOY and readiness counts it as Ready.
2. Deploy the rest on open ground, so that everything reads Ready.
3. Rules & play → **Start battle**. It is refused with "Invalid battle setup: $.units[n].position: The model base overlaps blocked geometry."
4. **Control:** move the water unit to open ground and press Start battle again. LIVE BATTLE starts.
