# What the application stores, and where

Every place user work is kept. Compiled by reading the source, not from memory —
this is the list the combined backup is built from.

**Nothing here leaves the browser except where the last column says otherwise.**
There is no account, no server-side copy and no cloud sync.

## Browser local storage — 11 keys

All keys are prefixed `nexus.`, an internal name kept deliberately: renaming it
would orphan every existing save. The visible product name is Battleground
Builder.

| Key | Holds | Written by |
| --- | --- | --- |
| `nexus.board.draft.v1` | The working board, saved continuously | `state/editor.ts` |
| `nexus.board.saved.v1` | The board at the last explicit Save | `state/editor.ts` |
| `nexus.battle.setup.v1` | Current battle setup | `simulation/deployment.ts` |
| `nexus.battle.setups.v1` | Named saved setups (most recent 40) | `ui/BattlePanel.tsx` |
| `nexus.battle.runtime.v1` | A saved in-progress battle | `state/combat.ts` |
| `nexus.battle.runtime.v1.previous` | The previous saved battle, for recovery | `state/combat.ts` |
| `nexus.battle.editor-backup.v1` | The board, preserved while a battle runs | `state/combat.ts` |
| `nexus.phase2.bundle.v1` | Game library and mechanics bundle | `simulation/phase2Storage.ts` |
| `nexus.phase2.bundle.v1.backup` | Previous bundle, for recovery | `simulation/phase2Storage.ts` |
| `nexus.manual-mechanics.v1` | Manual mechanics authoring state | `ui/CombatPanel.tsx` |
| `nexus.manual-mechanics.setup` | Which setup those mechanics belong to | `ui/CombatPanel.tsx` |

## IndexedDB — 4 databases

| Database | Stores | Holds |
| --- | --- | --- |
| `nexus.simulation-runs.v1` (v2) | `batches`, `runs`, `decisions`, `frames`, `experiments` | Seeded batches, recorded runs, the decision journal, replay frames and comparisons. Usually the largest. |
| `nexus.content.v1` (v1) | `content` | The game library: stats, unit profiles, teams |
| `nexus.portable-battles.v1` (v1) | `saves` | Portable battle saves, current and previous |
| `nexus.simulation.v1` (v1) | `mechanics`, `runs` | Mechanics lab library and saved test runs |

Records in `nexus.simulation-runs.v1` are stored as checksummed envelopes: a
record that fails its checksum is reported as corrupt rather than loaded.

## What each export covers

Before this release the app had several exports and no single backup. This is
what each one does and does **not** cover.

| Export | Covers | Does not cover |
| --- | --- | --- |
| Board → Export JSON | One board | Library, setups, battles, runs |
| Library → Export JSON | The game library | Boards, battles, runs |
| Battle setup → Export | One setup | Everything else |
| Portable battle bundle | One battle plus its configuration | Boards, runs |
| Simulation archive | One batch or experiment plus journals and replay | Boards, library, setups |
| **Data → Download full backup** | **Everything above, all 11 keys and all 4 databases** | Nothing |

The combined backup is in the **Data** panel. The feature-level exports remain
useful for sharing one board or one library with someone else; the full backup
is what protects against losing everything.

## What is sent to the server

Only simulation requests, and only while a check or simulation is running.

| Sent | Not sent |
| --- | --- |
| The board snapshot (structures, elements, markers, scene geometry) | The game library |
| The mechanic being resolved, as a dice specification | Saved battles or recorded runs |
| A seed, and unit stats relevant to the check | Any identity — there is no account |

This is why the app must **not** claim everything stays on your device. It
mostly does; board data is transmitted to resolve a check. The server does not
log it, does not store it, and holds nothing after the response. See
`release/PRIVACY-DRAFT.md`.

## Failure behaviour

| Situation | What happens |
| --- | --- |
| Storage full or denied | Save reports failure and prompts to export. The status bar switches to `EXPORT TO BACK UP`. Never a silent success. |
| Private browsing | Works for the session; the browser discards it on close. |
| Another tab edited the same board | Detected via the `storage` event; the user is told to reload before editing rather than having one tab overwrite the other. |
| A record fails its checksum | Reported as corrupt; the previous committed record is retained. |
| Interrupted write | The transaction aborts and the last committed checkpoint is kept. |
| Backup file unreadable | Rejected before anything is replaced. Verified by an end-to-end test. |

## Limits

| Limit | Value |
| --- | --- |
| Simulation archive | 50 MB |
| Run checkpoint | 50 MB |
| Portable battle | 50 MB |
| Game library bundle | 10 MB |
| Board file import | 5 MB |
| **Full backup** | **200 MB** |
| API request | 6 MB |

## Storage eviction

Browser storage is origin-scoped and can be cleared by the browser when disk
space runs low. The Data panel can request persistent storage, which makes
eviction less likely — it is not a guarantee and it is **not a backup**. The
panel says so.
