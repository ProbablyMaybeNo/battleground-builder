# Batch 35 review — Controlled experiments and analysis

Jobs 35.1–35.6 implemented and verified. Final user release acceptance remains pending.

Designers can freeze a paired baseline/variant with identical scenario, teams, policies and seeds, varying one supported battle rule, deployed profile stat, or content weapon damage/penetration. Both manifests and runs save atomically. Each version can run/resume independently. Reopen and checksummed JSON archives preserve the whole experiment; duplicate identities and corruption are rejected without replacing existing records.

Analysis derives rounds/actions, win/draw outcomes, casualties, net health loss, objective points, AP/shared/unit-resource spending, ammunition/charges and action/check effectiveness from recorded frames. Only matched finished pairs count; missing/failed/capped/stalled/unsupported results are excluded explicitly. Distributions, sample counts, Wilson win intervals and approximate mean intervals expose uncertainty. JSON contains provenance/raw observations/summaries; CSV contains observations and excluded seed rows with formula-injection escaping.

Movement arrivals, casualties and newly contested objectives appear on a top-down saved-board heatmap. Version, activity and elevation filters, per-cell event counts and source-run/action links explain what each cell represents. This uses SVG footprints; the underlying replay uses the original Three.js meshes.

Affected systems: src/simulation/runExperiments.ts, runStorage.ts; src/ui/ExperimentPanel.tsx, SimulationRunsPanel.tsx, density.css and lazy panel loading; unit/stat/weapon regression suites and browser experiment/archive workflows.

Validation: frozen-input equality, legal and invalid variations, zero/one/extreme/identical samples, draws and paired exclusions, duplicate seeds, CSV reconciliation, atomic archive round trips, browser exploration and reopen. Full observation/analysis of 100 synthetic replicas of a completed small run took 67 ms. See BATCH36-REVIEW.md for shared release evidence.

Limits: one variation per experiment; weapon variation addresses content-library weapons, not every advanced equipment template field. Resource/damage metrics measure positive net changes per action, so intra-action recovery can offset spending. Different decisions can consume different dice positions even with shared seeds. These observations do not establish overall game balance. Unknown/custom rulebook mechanics still require supported authored operations or future implementation.
