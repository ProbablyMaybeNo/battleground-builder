# Minimal reproduction — BUG-20260918-1753 (D11)

**Repro rate:** 1/1 in a live batch, plus the deterministic `repro.ts` (re-run 2026-09-19 against the current checkout: reproduces). The formal 3× repeat required by the QA process is
**outstanding** unless stated otherwise above.

## Setup

None for the scripted repro. The live path needs an automated batch on the Summed roll-over reference battle.

## Steps

**Scripted (fastest).** From the repository root, run:

```
npx tsx testing/bugs/BUG-20260918-1753-D11-flight-preview-accepts-occupied-destination/repro.ts testing/bugs/BUG-20260918-1753-D11-flight-preview-accepts-occupied-destination/D11-seed13-run.json
```

**In the UI:**
1. On a live battle with Flight available, choose Flight for a unit, with a destination on another model's base.
2. The preview reports the landing as valid.
3. Commit. The move is refused with "Invalid battle setup: $.units[n].position: The model base overlaps blocked geometry."
