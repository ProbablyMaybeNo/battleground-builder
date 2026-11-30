# Automated battles, replay and experiments

Run `npm install`, then `npm run dev`. Use the local address printed in the terminal. Python 3.13 is required for numeric checks. For a production build, use `npm run build` and `npm run preview`; preview includes the local Python bridge.

## Make your own test battle

1. Build a board, or import a board file. Save a browser restore point and export a portable backup.
2. In Library, define stats, profiles, equipment and teams. In Mechanics, author checks and the supported tactical rules. Save the definitions before starting a battle.
3. In Battle, choose teams, deploy models, review rules and start. Play a few actions manually to confirm that movement, checks, costs and objectives match your intent.
4. Open Automated players. Set each team to Human or Automated. Tune objectives, aggression, caution, targeting and movement. Bind numeric checks for morale/rally and every authored sequence step that you want the policy to resolve. Configure retreat distance if routing can require it.
5. Use Run automation for the visible battle. Pause stops after any in-flight action finishes. Decision explanations show the chosen command and rejected alternatives. Save battle progress explicitly before leaving.

The policy scores legal commands using your settings. It does not inspect future dice rolls or learn a strategy. Movement uses bounded routing; complex scenarios may need policy priorities. Unsupported choices stop with a reason instead of guessing. The app provides configurable mechanics for individual-model games; it does not automatically understand an arbitrary rulebook or prove game balance.

## Run repeatable batches

Open Simulation batches and Create a batch. Choose a name, 1–100 distinct seeds, 1–4 workers, a delay and a per-run time limit. Save, then start. Each run owns its frozen inputs and commits progress after every action. You can return to editing while the workers run.

Cancel, close or reload the app to stop work. Reopen the saved batch and choose Start / resume batch. Recovery resumes the latest committed action. Failed runs can be retried; capped, stalled and unsupported runs preserve diagnostics. Changing the engine build requires a fresh batch; older records remain available for export and compatible recorded replay.

Only finished games count toward wins. Draws are separate results. A time, action or round cap is not a victory. A failed check service call does not commit a partial battle action.

## Inspect a replay

Expand a saved run and choose Replay recorded battle. Step forward/back, jump to a round, seek an action or play at the chosen speed. Rotate and zoom the recorded board; select an interior floor as needed. Yellow lines show movement, orange lines show targets and red marks show newly eliminated models. Objective labels show saved ownership/contest/carrier state.

The event explanation includes costs and effects. Open each recorded check to inspect its dice, modifiers and audit data, or open policy alternatives. Replay applies saved state changes; it never rolls again or changes your live battle. Older runs created before replay recording cannot be reconstructed: preserve their exported journals and use their final saved board.

## Compare a controlled change

Open Controlled experiments. Select one battle rule, a deployed profile's stat, or a content weapon's damage/penetration. Give the variant a different value and select matched seeds. Saving freezes baseline and variant together. Run baseline and variant, then Compare saved results. Either version can be resumed independently.

The results include wins/draws, rounds, actions, casualties, health loss, total objective points, action-point/shared-pool/unit-resource spending, ammunition and charges and recorded check success. Underlying results show action counts and damage/check outcomes by command type. These are descriptive measures: net health loss is not necessarily attack damage, and recovery within an action can offset measured spending.

Only pairs where both versions finished enter the comparison. Excluded seed pairs show each side's status. Rate intervals use the Wilson method; mean intervals use a normal approximation and need adequate samples. A single observation has no mean confidence interval. Identical seeds preserve random inputs, but changed decisions may consume different sequences of rolls.

Board activity can be filtered by version, movement/casualty/contest activity and elevation. Intensity means events per cell; it does not mean distance, time spent or causal advantage. Expand a cell's trace to open its source run and seek to the listed action.

Export analysis JSON/CSV for summaries and observations. Export reproducible experiment includes both frozen batches and full replay records. Import that archive in Simulation batches on another local browser to inspect it. Duplicate identities are refused rather than replacing existing saves.

## Recovery and limits

- Keep exported backups. Browser storage is local to the browser profile and origin (including port); clearing site data removes local saves.
- A write/quota failure retains the previous committed checkpoint. Use fewer seeds or shorter runs if a batch/archive exceeds the 50 MB limit.
- A corrupt archive is rejected before import. Existing records are not replaced. Preserve the original file when reporting a problem.
- Engine versions freeze the simulation implementation. Use the original build to resume old runs; replay can inspect a compatible recorded format without executing the old engine.
- The Python bridge must be running for new checks. An unavailable service produces an explicit failed run that can be retried after the service recovers.
- Use one active batch per browser origin. Other tabs report when a runner already owns the batch lock.
- Batch workers stop when the app/browser closes. This is local recovery, not a background service that runs while the computer is off.

## Reference systems and verification

Open Battle → Demos and saved battles → Portable saves and recovery → Reference battles to load summed roll-over and success-pool examples. Enable Configure both teams for automation to prefill supported policy bindings; execution remains paused until you start it. The repository also contains these reference battles in `src/simulation/referenceBattles.ts`. They exercise different turn structures and objective lifecycles. The Opposed roll-under reference battle was removed; Opposed check and Roll-under check remain in the Mechanics lab. The release tests compare manual engine commands, automated commands and recorded playback. `PHASE3-RELEASE-VERIFICATION.md` records budgets; the batch review records actual results and any open release gates.
