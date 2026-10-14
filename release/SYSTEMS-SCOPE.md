# Systems: proposed project scope

A System is an optional named workspace for one game or ruleset. It groups existing boards, Library items, mechanics, battle setups, and test results. Creating a stat, unit, board, or mechanic must never require creating a System first.

## First usable slice

1. Let subscribers create, rename, select, and delete a System in their account. Deleting a System must not delete its member items unless the user separately chooses to delete them.
2. Let users add or remove independently saved items from a System. An item can belong to more than one System. Show its memberships and whether it has unsaved session changes.
3. Filter Library, Mechanics, and Battle pickers to the selected System, with an explicit **All items** choice. Do not silently change the user's existing library or board when switching Systems.
4. Save Everything within a System as an explicit snapshot. Show which board, item versions, and test inputs the snapshot captured; restoring must preserve the existing full-workspace recovery safeguards.
5. Run tests against the selected System's snapshot, not unrelated account items. Flag missing references (for example, a unit whose stat was not added) before testing, and offer a direct path to add the dependency.

## Storage and safety decisions before implementation

- Store membership as account-owned IDs, not a new copy of every item. Keep versioned snapshots for reproducible tests, because editing an item later must not silently rewrite old results.
- Enforce ownership and subscription access on the server/database, including membership changes. A client-side filter is not an access control.
- Decide how to handle shared membership when an item is edited: either update its current version in every System or require an explicit version choice. The UI must make this visible.
- Keep the current complete-workspace saves readable. Any schema change needs a migration and restore tests, not just new UI.

This is a scope proposal, not an implemented System or a database migration.
