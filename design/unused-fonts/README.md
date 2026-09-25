# Unused display fonts

These five families were in `public/`, so every build shipped them to every
visitor — about 5.2 MB — although no stylesheet, `@font-face` rule or script
references any of them. The app's only webfont is JetBrains Mono, imported
through `@fontsource` in `src/main.tsx`.

They were moved here for the public release so that the deployed app carries
only the assets it uses. Nothing was deleted; if a terminal display face is
wanted later, move the chosen family back into `public/` and add a real
`@font-face` rule and an attribution entry in `LICENSING.md`.

| Family | Licence | Note |
| --- | --- | --- |
| Datatype | SIL OFL-1.1 | Attribution required if shipped |
| Flexi IBM VGA True | Custom (VileR / int10h.org) | Read `LICENSE.TXT` before shipping |
| Liberation Mono | SIL OFL-1.1 | Reserved font name |
| Toshiba Sat | **CC BY-SA 4.0** | Share-alike; take advice before shipping |
| VT323 | SIL OFL-1.1 | Attribution required if shipped |
