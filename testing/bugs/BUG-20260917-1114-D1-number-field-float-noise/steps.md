# Minimal reproduction — BUG-20260917-1114 (D1)

**Repro rate:** 1/1 observed live. The arithmetic itself is deterministic, and was checked directly for 0.3, 0.7, 1.4 and 2.3. The formal 3× repeat required by the QA process is
**outstanding** unless stated otherwise above.

## Setup

A Library with at least one unit profile.

## Steps

1. Library → Units → **Edit** a unit.
2. Token appearance: Base shape **Circle**. Type `1.4` into **Base diameter** and press **Save**.
3. **Edit** the same unit again. Base diameter reads `1.4000000000000001 in`.
4. The saved profile in browser storage holds `baseDiameter: 1.4000000000000001`.
