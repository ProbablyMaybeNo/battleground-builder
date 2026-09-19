# Minimal reproduction — BUG-20260918-1627 (D7)

**Repro rate:** 2/2 (M15-11 and M15-11A). The formal 3× repeat required by the QA process is
**outstanding** unless stated otherwise above.

## Setup

Any two-team battle started from the Battle panel.

## Steps

1. Rules & play: set **Round limit 2** and turn structure **Whole team**, then **Start battle**.
2. Press **End turn** repeatedly, reading the header after each.
3. The header passes "ROUND 3 / playing" and keeps going (to round 8 in the run). No outcome appears.
