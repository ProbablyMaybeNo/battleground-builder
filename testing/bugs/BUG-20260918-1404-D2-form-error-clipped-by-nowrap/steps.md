# Minimal reproduction — BUG-20260918-1404 (D2)

**Repro rate:** 2/2 observed (interactions 4 and 8), with the same measurement both times. The formal 3× repeat required by the QA process is
**outstanding** unless stated otherwise above.

## Setup

A Library with at least one equipment item. Viewport 1440×900.

## Steps

1. Library → Equipment → **Edit** an item.
2. Clear **Item name** and press **Save**.
3. The alert appears to the right of Save/Close, truncated at "…expected a non-emp". The dialog body gains a horizontal scrollbar.
