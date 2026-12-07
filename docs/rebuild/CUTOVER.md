# Cut-over: web-next replaces web/

Proposal, 2026-12-07. Do it only after the go-live checklist passes and the
owner has seen web-next on a sitekeeper preview.

## 1. Preview first
1. `python3 web/bundle.py && python3 web-next/build_fonts.py && python3 web-next/build_sw.py`.
2. Deploy web-next (with the web/ engine files it imports) as a sitekeeper
   **preview** only; owner walks it on a phone and a desktop.

## 2. Move the files (one commit, on a branch)
1. Engine stays where it is: `web/js/builder/*`, `web/js/sync/*`,
   `state.js data.js i18n.js matching.js templates.js lightink.js paper.js
   printfit.js rosterlist.js icons.js lucide.js sample.js util.js swipe.js
   gatherings.js warband.js print.js import.js`, `web/bundle.py`, data,
   templates, images, fonts (TTF kept for build.py and the card renderer).
2. Move `web-next/index.html`, `css/app.css`, `js/*.js`, `js/views/*`,
   `fonts/*.woff2`, `art/*`, `build_fonts.py`, `sw.template.js` into `web/`
   (`web-next/js/x.js` → `web/js/next/x.js` keeps names apart from the
   engine); rewrite the `../../web/js/` imports to `../` (one sed).
3. Fold `web-next/build_sw.py` into `web/bundle.py` (notes in its
   docstring): one tree, skip `fonts/*.ttf` from the precache, keep the
   template's ttf→woff2 rule, run `build_fonts.py` first.
4. Delete the old view layer and CSS: `styles.css design-v5.css
   design-palettes.css select.css select-demo.html design-reference.html`,
   `js/main.js builder-tab.js builder-campaign.js builder-bazaar.js
   builder-afterbattle.js builder-play.js builder-picker.js builder-fold.js
   choice.js library.js dialog.js toast.js design-palettes.js pwa.js
   sync/ui.js` (pwa and sync UI are re-done in views/settings*.js).
5. `web-next/serve.py` goes; `web/serve.py` serves the one tree.

## 3. Tests
Kept unchanged (engine): every `tests/*.test.js` that imports only engine
modules (afterbattle, appjson, boxes, campaign, campaignfixes, catalog,
codec, compare, decisions, enginefixes, gearstash, ledger, lightink,
messages, paper, pickorder logic, play, printfit, rosterlist, rulehelp,
rules, share, specials, store, swipe, sync, sync-keys, undo, …).

Dropped or replaced, because they read the old view files or old CSS:
| Old test | Why it goes | Replaced by |
|---|---|---|
| clarity.test.js | greps builder-tab/campaign/picker/play/library/main.js and the old CSS for labels, caps, primaries | tests/next-static.test.js + ui-next tests (one primary, named icon buttons, no select) |
| contrast.test.js | reads styles.css / design-v5.css / design-palettes.css | next-static "text tokens reach 4.5:1" |
| navdot.test.js | the unsaved-draft dot: web-next saves every edit, no drafts | none needed (autosave + undo) |
| palette-migration.test.js | theme palettes: light only now | next-static "light only" |
| fold.test.js | builder-fold.js (fold state in localStorage) | builder.test.mjs fold checks (fold state is per session) |
| pickorder.test.js (source-reading part) | reads builder-picker.js | builder.test.mjs "rule-breakers last"; its pick-order.js logic tests stay |
| lowfixes.test.js (slotsOf part) | imports builder-play.js | point it at web-next play.js's slotsOf, or move slotsOf into builder/play.js |
| tests/ui/*.mjs | drive the old DOM | tests/ui-next/*.mjs (builder, campaign, play, cards, print, settings, pwa, fix1) |

`tests/ui-next/print.test.mjs` compares printed PDFs against the old app;
after the move, keep a frozen copy of the old print path or a saved PDF
fixture as the oracle.

## 4. Go live
Run all tests, deploy to sitekeeper (preview → activate after owner OK),
check the update notice on a phone that has the old app installed (the new
service worker replaces the old cache; the kill switch stays available).
