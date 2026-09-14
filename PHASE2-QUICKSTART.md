# Phase 2 manual quickstart

Run `./Start-Battleground.ps1` from PowerShell in this repository. It checks Node dependencies and Python 3.13, builds production assets, and opens the app. Use `-Port 5216` if 5173 is occupied, or `-NoOpen`. Stop that instance with `./Stop-Battleground.ps1 -Port 5216`. Set `NEXUS_PYTHON` to a Python executable if needed. Logs are in `.local-launch/`.

1. Open **Library** and choose a category to create teams, profiles, equipment and stats.
2. Open **Battle**, select teams and place required units on the existing board. **Deploy** contains facing, equipment and spatial checks. **Review rules** opens rules and start controls.
3. Open **Author actions, effects and advanced rules**. In **scenario / terrain**, expand **Phase 2 package (structured JSON) · Expert JSON**. Save before starting.
4. Start the battle. The board, content and rules are frozen. Use movement, action, reaction and objective controls. A checked objective creates a pending choice; enter manual dice or leave the field blank for seeded resolution. Other actions wait for that choice.
5. **Save** is the quick browser save. For larger records, open **Battle files and examples**, then **Portable saves and recovery**, then **Save portable battle**. IndexedDB supports records up to 50 MB and retains one previous valid copy transactionally. Browser/disk quotas still apply.
6. After reopening, expand **Demos and saved battles** to load the quick save or access portable load/recovery. Recovery is explicit. Export a portable file for a backup outside browser storage; use **Import battle** to reopen it.
7. Nested **Phase 2 reference battles** controls open summed roll-over, success-pool and opposed/roll-under examples with different turn orders, AP, resources and goals. **Reset scenario snapshot** restores the frozen initial battle. **End battle** closes an unfinished battle and awards final objective points once.

Objective AP/resource payment defaults to each attempt; `payment: success` charges only success. Capture interaction points are limited to once per objective/team/round; portable delivery points to once per objective. Hold/contest control follows eligible models in contact. Incapacitated or eliminated carriers drop objectives at their last position. Scoring supports interaction, activation, team-turn, round and battle-end boundaries.

Victory combines enabled clauses with flat `any` or `all`. Survival applies at a positive scenario round limit; zero means unlimited. Extraction needs a delivered objective. Undeployed reserves remain alive for elimination. Simultaneous qualifiers draw when configured, otherwise frozen team order breaks the tie. No-progress limits count rounds since position, health, objective or score progress. Automation and replay remain Phase 3 work.

If storage fails, keep the open battle and export a portable file. Use **Recover previous portable save** or **Recover previous quick save** after corruption. Clearing browser site data removes local records. Server stop/start is not an operating-system restart: actual machine-restart verification and user acceptance are separate checks.


## First battle in five minutes

Use the included `verification/phase2-first-battle.json` as a small guided check, save and victory example. It is exported from the same fixture exercised in the browser regression.

1. Launch the app, open Battle, expand Demos and saved battles and import that file with Import battle.
2. Choose the first Cyan Scout as Active unit. It starts within reach of the Relay objective.
3. Click capture objective. The pending objective check appears. No AP or dice has been spent yet.
4. Expand Battle files and examples, then Portable saves and recovery, and Save portable battle. Reload the page. Under Demos and saved battles, open Portable saves and recovery and Load portable battle. The check is still pending.
5. Enter `6` in Objective manual dice and Resolve objective check. Cyan wins; the log records one check and one AP spent. Save or export the finished battle.

For a fresh authored scenario rather than a resumed game, Export scenario template uses the original setup and retains its base rules, frozen system and scenario while omitting the live runtime. Import battle starts that template fresh. Older bundles without base rules retain their default-rule compatibility path.
