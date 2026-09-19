# Minimal reproduction — BUG-20260918-1456 (D4)

**Repro rate:** 1/1 observed, checked at two moments (right after leaving, and after reopening the panel). The formal 3× repeat required by the QA process is
**outstanding** unless stated otherwise above.

## Setup

A battle setup in progress, with at least one unit placed.

## Steps

1. In the Battle panel, press **Back to board editor**.
2. Search the page text and title attributes for "Battle paused". It is absent. The status bar shows whatever editor notice was last set.
3. Reopen the Battle panel. The progress line reads "Select teams below to begin." Only the **Resume current setup** button shows that a setup is paused.
