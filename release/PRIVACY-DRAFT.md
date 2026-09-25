# Privacy notice — DRAFT for owner approval

⚠ **Not published, not approved, not legal advice.** Written by reading what the
code actually does. Two things must happen before it goes live:

1. **You confirm the hosting provider's logging and retention.** §4 has a gap
   only the account holder can fill. Do not publish it with that gap.
2. **A qualified adviser reviews it** if you are in scope for UK GDPR, EU GDPR,
   CCPA or similar. Whether you are depends on where your users are.

Placeholders in `[SQUARE BRACKETS]` need real values.

---

## Privacy notice for Battleground Builder

**Last updated: [DATE]**

Battleground Builder is a browser tool for designing tabletop boards and testing
game rules. It is currently a free beta.

### 1. There is no account

You do not register, and there is no login, username or password. We do not know
who you are.

### 2. Your work stays in your browser

Boards, game libraries, battle setups, saved battles and recorded simulation
runs are stored **by your browser, on your device**. They are never uploaded and
we cannot see them.

This means:

* We cannot recover your work if you lose it. Use **Data → Download full
  backup**.
* Clearing site data for this site deletes it.
* It does not follow you to another browser, another device, or a different web
  address.

### 3. What is sent to the server, and when

When you run a **check** or a **simulation**, the app sends the data needed to
resolve it:

* the board layout being used (structures, objects, geometry),
* the rule being resolved, as a dice specification,
* a numeric seed and the unit statistics that rule refers to.

It is used to compute the result and returned to you. **It is not stored, not
written to a database, and not logged.** Nothing persists after the response.

We do **not** send your game library, your saved battles, or your recorded runs.

Editing, saving, importing, exporting and backing up work entirely in your
browser and send nothing.

### 4. Server logs

Each API request writes one line recording the time, which operation ran, the
resulting status code and how long it took. **It never contains your board data
or anything you have written.**

⚠ **[OWNER: complete before publishing.]** The hosting provider, [PROVIDER],
keeps its own logs independently of the application. These typically include IP
addresses, request URLs and timestamps. Confirm from [PROVIDER]'s documentation
what is recorded and for how long, and state it here. Do not claim a retention
period you have not verified.

### 5. Cookies and tracking

The app sets **no cookies**. There is no analytics, no advertising, and no
third-party tracking.

It uses your browser's local storage and IndexedDB to keep your work. That
storage is not a cookie, is not sent to any server, and is readable only by this
site in this browser.

No content is loaded from third parties. Fonts, icons and code are served from
this site's own domain, so no outside service sees your visit.

### 6. Children

Not directed at children and it collects nothing that would identify anyone of
any age.

### 7. Sharing

We have nothing to share. No data is sold, rented or passed to third parties,
because none is collected or retained beyond the logs in §4.

### 8. Your rights

There is no account and no stored personal data, so there is nothing to export,
correct or delete on request. Your own work is under your control in your
browser, and you can delete it by clearing site data for this site.

⚠ **[OWNER]** If [PROVIDER] logs IP addresses, those logs may be personal data
under UK/EU law. Take advice on whether a lawful basis and a retention statement
are needed here.

### 9. Security

Served over HTTPS. Requests are size-limited, rate-limited and time-limited. The
service runs as an unprivileged user with a read-only filesystem.

This is a beta. It has not had an independent security audit, and we do not
claim certification under any standard.

### 10. Changes

Material changes will be reflected in the date at the top. Adding accounts,
payments, uploads or analytics would require a substantially different notice.

### 11. Contact

⚠ **[OWNER: add a working contact address.]**

---

## Notes for the owner

**What makes this notice honest, and what would make it dishonest**

* Do **not** say "everything stays on your device". It is nearly true and
  therefore tempting — but board data is transmitted to resolve a check. §2 and
  §3 are split precisely so the notice stays accurate.
* Do **not** claim zero retention until you have checked the provider (§4).
  Application-level retention is zero; the platform's is not yours to assert.
* Do **not** claim GDPR compliance, certification or an audit. §9 deliberately
  states the opposite.

**What would force a rewrite**

Accounts or logins · payments · cloud saves · user uploads or a public gallery ·
any analytics, even privacy-preserving · error reporting that captures user
content · email collection, including a mailing list.
