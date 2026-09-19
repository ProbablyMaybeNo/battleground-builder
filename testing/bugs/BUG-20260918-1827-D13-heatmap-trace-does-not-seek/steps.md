# Minimal reproduction — BUG-20260918-1827 (D13)

**Repro rate:** 1/1 observed; the source trace agrees. The formal 3× repeat required by the QA process is
**outstanding** unless stated otherwise above.

## Setup

A saved experiment with completed runs (e.g. damage 1 → 2 on the automated Summed roll-over reference battle).

## Steps

1. Experiment results → heatmap → open **Trace activity to recorded runs** → open the first cell.
2. Press a trace button labelled "… · action N · …" with N > 0.
3. The replay opens at "Action 0 / total", not at action N.
