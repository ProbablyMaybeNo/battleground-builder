# Minimal reproduction — BUG-20260918-1716 (D9)

**Repro rate:** 1/1 live, plus the deterministic `repro.ts` (re-run 2026-09-19 against the current checkout: reproduces). The formal 3× repeat required by the QA process is
**outstanding** unless stated otherwise above.

## Setup

Any setup whose content differs from the one open when the game system was saved.

## Steps

**Scripted (fastest).** From the repository root, run:

```
npx tsx testing/bugs/BUG-20260918-1716-D9-saved-system-breaks-other-setups/repro.ts testing/bugs/BUG-20260918-1716-D9-saved-system-breaks-other-setups/D9-saved-system-and-setup.json
```

It prints the refusal for the saved system and a normal start for the default system.

**In the UI:**
1. Load a reference battle and go back to its setup. In Rules & play, open **Author actions, effects and advanced rules** and press **Save system**. The system is written to `nexus.manual-mechanics.v1`.
2. Back to board editor. Begin a new setup from the Library teams (stats `example.stat.*`) and deploy every unit.
3. **Start battle** is refused with "Invalid battle setup: $.units[0].stats.armor: references a missing stat".
