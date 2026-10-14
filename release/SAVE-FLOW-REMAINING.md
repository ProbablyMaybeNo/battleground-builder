# Save-flow work still needed before release

The app has account saves and session-only working data. This local branch distinguishes them in Board, Library files, Battle setup, Data, and the Field Guide, but the flow is not yet complete or deployed.

1. Test a real subscriber end to end on staging: save a board, a Library item, a mechanic, a battle setup, and Save Everything; sign out; sign in on another browser; restore each one. Verify subscription expiry removes access without deleting data.
2. Replace the remaining ambiguous `Save` labels in Library editors and live-battle controls with either a session action or an account action. Provide a direct individual save for reusable structures and components only after a corresponding restore/use flow exists.
3. Free work is not stored in the account, but browser `sessionStorage` may be restored by some browsers, and tab-scoped IndexedDB databases can remain on disk after a tab closes. Do not promise immediate physical deletion on close. Design cleanup that does not erase another active tab or a checkout return before claiming this behavior.
4. Check every download/export path against the intended subscription policy; preventing an anchor click alone is not a complete download gate. Test both browser and API paths.
5. Recheck the complete-workspace restore and rollback path with actual account data before promoting these save-flow changes to the public branch.
