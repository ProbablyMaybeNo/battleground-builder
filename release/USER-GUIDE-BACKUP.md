# Keeping your work safe

Written for people using the app. Suitable for publishing as a help page or
sending to beta testers.

---

## The one thing to understand

**Your work is saved by your browser, on your computer. It is not in an
account, and there is no copy anywhere else.**

That is why the app is free and needs no sign-up. It also means: if your
browser loses the data, it is gone, and nobody can recover it for you.

Take a backup. It takes five seconds.

## Taking a backup

1. Open the **Data** panel (the hard-drive icon in the left rail).
2. Click **Download full backup**.
3. Save the file somewhere that is not just this computer — cloud storage, a
   second drive, an email to yourself.

The file is named with the date, for example
`battleground-builder-backup-2026-09-25.json`, so successive backups do not
overwrite each other.

**One file contains everything:** every board, your game library, battle setups,
saved battles, recorded simulation runs and comparisons.

### Do this when

* You have finished something you would be annoyed to lose.
* Before clearing your browser history or site data.
* Before changing computer or browser.
* Before a browser update you are unsure about.
* Once a week if you use the app regularly.

## Restoring a backup

1. Open the **Data** panel.
2. Click **Restore from backup file** and choose the file.
3. The app checks the file. If it is not a valid backup, it says so and changes
   nothing.
4. It then asks you to confirm, because **restoring replaces everything
   currently in this browser**.
5. Confirm, then reload the page.

If the current browser holds work you have not backed up, download a backup
*first* — restoring will replace it.

## Moving to another computer or browser

Your work does not follow you. Browsers keep this kind of storage separate per
browser, per device, and per web address.

1. On the old one: **Download full backup**.
2. Move the file across.
3. On the new one: open the app, **Restore from backup file**, reload.

### If you used the app at `localhost` or a preview address

Work saved at `http://localhost:5173`, or at any preview or staging address, is
**not** visible at the public address. Browsers treat each address as a separate
box, and no setting changes that.

**Export before you switch:**

1. Open the old address exactly as before.
2. Data → **Download full backup**.
3. Open the public address.
4. Data → **Restore from backup file**.

If the old address no longer starts, the data is still in your browser's storage
for that address; getting it out means starting that version again. This is much
easier to do before you switch than after.

## Things that delete your work

| What | Effect |
| --- | --- |
| Clearing browsing data with "cookies and site data" ticked | Deletes everything for this site |
| "Clear data on exit" settings | Deletes it every time you close the browser |
| Private or incognito windows | Everything disappears when the window closes |
| Browser reclaiming space when the disk is nearly full | May delete it without warning |
| Uninstalling or resetting the browser | Deletes it |
| Some "PC cleaner" utilities | Often clear site data |

In the Data panel, **Ask the browser to keep this data** makes the disk-space
case less likely. It is not a guarantee and it is not a backup.

## Checking what is stored

The Data panel shows how many settings and records are held, the size of a
backup, and how much of your browser's allowance the app is using.

## Individual exports

Elsewhere in the app there are exports for a single board, the game library, a
battle setup and simulation archives. Those are for **sharing one thing with
someone else**.

They are not a backup — each covers only its own feature. For backups, use
**Download full backup**.

## If something goes wrong

**"Storage unavailable" or the status bar shows EXPORT TO BACK UP**
The browser is refusing to save — usually a full disk or a privacy setting.
Export your board immediately, then free up space or check your settings. The
app will not pretend a failed save succeeded.

**"Another browser tab changed this board"**
The app is open in two tabs and they disagree. Reload before editing further, so
one tab does not overwrite the other's work.

**A restore reported items it could not write**
Usually storage is full. Free up space and restore again. The message names what
failed.

**Your work has already gone**
If you have a backup file, restore it. If not, check whether the same browser
profile still has it under a different address (see above). Without a backup and
without the original address, it cannot be recovered — by you or by us.

## A note on simulations

Checks and simulations need an internet connection: they run on the server.
Everything else — editing, saving, exporting, backup and restore — works
offline.

If the service is busy, the app waits and retries rather than failing your run.
If it is unavailable, you will see a clear message and your work is untouched.
