# Phase 2 manual quickstart

1. Open **Library** and create or select the teams and unit profiles.
2. Open **Battle**, select the teams, save the deployment, and place every required unit on the existing board.
3. Open **Author actions, effects and advanced rules**. The **scenario / terrain** tab edits the linked Phase 2 package as structured JSON. Save the package before starting.
4. Start the battle. The package and board are frozen into the battle snapshot. The live panel shows scenario state, objective scores, reserve arrivals and the Phase 2 event log.
5. Use the existing manual controls for movement, sight, checks, actions, reactions and pending sequences. Use **Reset scenario snapshot** to restore the original deployment for another manual run.
6. Save from the battle panel before leaving. The saved runtime retains terrain state, objective ownership, scoring history, reserve state, pending choices, manual dice and event order.

The three reference contracts are `summed-roll-over`, `success-pool`, and `opposed-roll-under`. They share the manual event and persistence contracts while using different check, turn and resource settings. Automated action selection, replay analysis and batch simulation remain Phase 3 work.

When a bundle is too large or local storage is unavailable, use the package export and the supported portable bundle APIs in `src/simulation/phase2Storage.ts`. Invalid imports are rejected before replacing the previous copy; interrupted writes restore the previous local copy.
