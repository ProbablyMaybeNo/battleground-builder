# Minimal reproduction — BUG-20260918-1819 (D12)

**Repro rate:** 1 save plus 1 no-save input check, covering 4 inputs. The formal 3× repeat required by the QA process is
**outstanding** unless stated otherwise above.

## Setup

A live automated battle (e.g. the Summed roll-over reference battle, with "Configure both teams for automation" ticked). Battle panel → Create an experiment → Battle rule, damage.

## Steps

1. Click into **Variant value** and type `1e999` one key at a time, reading the field after each key: 1 → "1", e → "0", then "09", "099", "0999".
2. Name the experiment and save. The summary reads "rule change: 1 → 999".
3. Clear the field. It shows "0". Type `-1`. It shows "01".
