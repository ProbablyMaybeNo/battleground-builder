# Minimal reproduction — BUG-20260918-1829 (D14)

**Repro rate:** 1/1 observed; the source trace agrees. The formal 3× repeat required by the QA process is
**outstanding** unless stated otherwise above.

## Setup

A saved experiment with 12 matched seeds on the automated Summed roll-over reference battle, with both versions run.

## Steps

1. Experiment results → **Export reproducible experiment**. The file is about 68 MB.
2. Open `http://localhost:5231` (a separate local origin) → Battle panel → Simulation batches → **Import saved batch or experiment**, and choose the file.
3. It is refused with "Archive exceeds 50 MB.", and nothing is stored.
