# Licensing and attribution

Prepared for the public beta. **This is a release checklist, not a legal
opinion.** Items marked ⚠ need an owner decision or professional advice.

## 1. The application's own licence — ⚠ decision needed

`package.json` previously declared **ISC**. No evidence was found that this was
a considered choice: there was no `LICENSE` file, no copyright header in any
source file, and no licence statement anywhere in the repository. Declaring a
permissive open-source licence by accident would let anyone copy, modify and
redistribute the whole product.

The field is now `"license": "SEE LICENSE IN LICENSING.md"` and the package is
marked `"private": true`, so nothing can be published to npm unintentionally.

**You must choose one before launch:**

| Choice | Effect |
| --- | --- |
| All rights reserved (proprietary) | Default if you say nothing. Hosting the app publicly does not give anyone rights to the source. Recommended while the business model is undecided. |
| A permissive open licence (MIT/Apache-2.0) | Anyone may use, modify and redistribute, including commercially. |
| A copyleft licence (AGPL-3.0) | Anyone may use it, but a modified hosted version must publish its source. |

Publishing the app and publishing its source are separate decisions. The
repository can stay private either way.

## 2. Assets shipped to the browser

### Webfont — JetBrains Mono

* **Licence:** SIL Open Font License 1.1
* **Copyright:** 2020 The JetBrains Mono Project Authors
* **Source:** `@fontsource/jetbrains-mono`, self-hosted from this app's origin
* **Obligation:** the OFL requires the copyright notice and licence to travel
  with the font. **Satisfied:** `scripts/licenses.mjs` writes the notice into
  `dist/licenses.txt`, which the server publishes at `/licenses.txt`.
* **Reserved Font Name:** "JetBrains Mono". A modified version must be renamed.
  The font is used unmodified.

### Fonts removed from the distribution

Five display families sat in `public/`, so every build shipped roughly 5.2 MB of
them to every visitor. No stylesheet, `@font-face` rule or script referenced any
of them — the only mention was a stale CSS comment. They were moved to
`design/unused-fonts/` (see the README there) and no longer ship.

One of them, **Toshiba Sat, is CC BY-SA 4.0** — a share-alike licence, and the
"CC BY-SA" the launch plan flagged. Removing an unused share-alike asset from
the distribution is cleaner than carrying its obligations for nothing. If any of
these is wanted later, take advice on the Toshiba Sat and Flexi IBM VGA terms
before shipping them.

### Icons — Lucide

* **Licence:** ISC (Lucide), itself derived from Feather Icons (MIT)
* **Source:** `lucide-react`, bundled into the JavaScript
* **Obligation:** retain the copyright notice — satisfied via `/licenses.txt`.

### Application icon

An inline SVG data URI defined in `index.html`. Original to this project; no
third-party rights.

## 3. Third-party code

`dist/licenses.json` and `dist/licenses.txt` are regenerated on every build from
the actual production dependency graph. Development-only tooling (Vite,
TypeScript, Playwright, Vitest) is **not** distributed and is not listed.

At the release candidate: **63 production packages.**

| Licence | Packages |
| --- | --- |
| MIT | 51 |
| Apache-2.0 | 5 |
| ISC | 4 |
| BSD-3-Clause | 1 |
| SIL OFL-1.1 | 1 |
| Not declared | 1 |

All are permissive and compatible with either a proprietary or an open release.
No copyleft (GPL/AGPL/MPL) package reaches the browser.

**`webgl-constants`** declares no `license` field in its `package.json` but
ships an MIT `LICENSE` file (Copyright 2019 Tim van Scherpenzeel). It arrives
transitively through `@react-three/drei`. Treated as MIT on the strength of the
bundled file; ⚠ confirm if a strict audit is required.

## 4. The vendored simulation core

`simulation/vendor/sim_core/` is vendored Python, pinned by SHA-256 in
`simulation/vendor/SOURCE.json` and verified by `simulation/test_contract.py`.

**Provenance traced and resolved.** `SOURCE.json` records the upstream as
`Antigravity/apps/Settlements/test-bench/sim_core` — the owner's own Settlements
project on the same workstation. That directory was inspected during this
release preparation:

* All five vendored files hash-match the upstream copies exactly.
* No copyright header, licence file, SPDX tag or "adapted from" note appears in
  any of them, and no third-party package is imported: the modules use only the
  Python standard library.
* Only the game-agnostic modules were vendored; the Settlements adapters
  (`settlements.py`, `adapters.py`) were deliberately left behind, as
  `SOURCE.json` states.

On that evidence this is the owner's own code carried between two of his own
projects, which creates no third-party obligation. ⚠ Confirm that is right — you
are the only person who can say whether any of it originated elsewhere.

## 5. Content in the application

* The starter board ("Outpost / Sector 07"), all structure and object type
  names, the example mechanics and the Field Guide text are original to this
  project.
* No third-party game rules, army lists, trademarks or published rulebook text
  are included. The example mechanics are generic dice constructions (summed
  roll-over, success pool, opposed, roll-under) and are not taken from any
  published game.
* ⚠ **Product name.** "Battleground Builder" is descriptive and was not checked
  for trademark conflict. Do this before buying a domain or announcing.

## 6. What the app must not claim

Wording reviewed for the release:

* It is a configurable mechanics system, **not** an arbitrary-rulebook
  interpreter.
* Automated play is **policy-driven**, not learning AI.
* A simulation batch is **not** proof that a game is balanced.
* There is no multiplayer, no account and no cloud sync — do not imply any.

## 7. Outstanding before launch

1. ⚠ Choose the application licence (§1).
2. ⚠ Confirm the vendored `sim_core` is your own code (§4) — traced to your
   Settlements project with no third-party markers, but only you can confirm it.
3. ⚠ Check the product name for conflict (§5).
4. ⚠ Confirm `webgl-constants` if a strict audit is needed (§3).
5. Approve the privacy notice and terms in `release/PRIVACY-DRAFT.md` and
   `release/TERMS-DRAFT.md`.
