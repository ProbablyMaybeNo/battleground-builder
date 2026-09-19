# Minimal reproduction — BUG-20260918-1641 (D8)

**Repro rate:** 4 loads of the same pending portable save, with the results tabled above. The formal 3× repeat required by the QA process is
**outstanding** unless stated otherwise above.

## Setup

Import `verification/phase2-first-battle.json` (PHASE2-QUICKSTART step 1) and start it.

## Steps

1. Choose Cyan Scout #1 and press **capture objective**. "Pending objective check" opens.
2. Save a portable battle here, so that each variant can reload the same pending state.
3. **Variant A:** leave the combat **Rolls** field empty, enter `1` in **Objective manual dice**, and press **Resolve objective check**. The check succeeds, using seeded [6].
4. **Variant B:** reload, enter `1` in the combat **Rolls** field and `6` in Objective manual dice, then Resolve. The check fails, using [1].
5. Save the battle, then read the resolving event in it to see `manualRolls`.
