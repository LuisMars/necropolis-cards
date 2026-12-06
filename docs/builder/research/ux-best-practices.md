# UX best practices for the Necropolis gathering builder

Adapted from `sword-weirdos/builder/research/ux-best-practices.md` (sources and [SRC] evidence are listed there and were not re-fetched). Items tagged [NEC] follow from the Necropolis rules or from this app's own audit (`docs/ui-audit/AUDIT.md`, 2026-10-31) and review ledger; [PRACTICE] is general guidance or judgement. Nothing here was tested in a browser in this pass.

## How Necropolis differs from a points-list game

- **Two budgets, not one.** 300 obols to build, 350 to deploy, and the roster may be worth more than either (p. 17). A single "points used / limit" bar misleads. [NEC]
- **Few models, deep models.** 1–8 models (p. 6), each with a keyword, traits, gear, and for the leader spells and a mana split. Model cards carry the weight, not a long list. [NEC]
- **Lower is better for two stats.** Violence and Ranged are target numbers (7+ → 6+ is an improvement). Every modifier must show the result, not only "+1". [NEC]
- **A campaign changes the same gathering for months.** Treasury replaces the 300 budget; maladies, ambitions, lair upgrades and treasures change stats. Losing a save loses a campaign, not a list. [NEC]
- **The rules are a WIP PDF with errors** (its own example on p. 18 is 10 obols out). Warn, never block, and cite the page so a player can check. [NEC]
- **It is used at the table.** HP, AP, activations and a shared mana pool are tracked every turn on a phone lying on a table edge. [NEC]

## 1. Always-visible state

- One sticky summary bar: obols spent / 300 (or treasury once the campaign starts), model value / deployment limit, model count, warning count. On phones it sits at the bottom, above the draft bar. Never call the 300 budget "deployment limit" (open ledger item: the roster chip does). [NEC]
- Each model card header: name, type, keyword, cost. A folded card still shows the five stats and the cost, so a whole gathering can be scanned without opening anything. [NEC]
- Each stat shows where it comes from on demand: base + keyword + trait + lair + campaign entries. [NEC]
- Leader: "spells 3 of 4" and "mana 3 of 4 left" beside the controls, not only as a warning afterwards. [NEC]
- Warnings: inline at the cause, plus one count in the bar that jumps to the first. The same warning must not appear in four places (audit UX-007). Status never by colour alone. [PRACTICE; audit]

## 2. Flow

- Single-page editor. The only forced first step is the covenant, because it decides which models are legal (p. 17 step 2). One primary Start button on a first visit, and the first build action above the fold on a phone (audit UX-008, UX-016). [NEC]
- Leader first, pinned. Then minions in the order added, with move up/down.
- Changing covenant, leader type or keyword keeps everything and re-validates. If the app changes anything itself (forced keyword, mana moved), it says what changed and Undo restores it. [NEC]
- Undo for every edit (button and Ctrl/Cmd+Z), a confirm only for what Undo cannot bring back cheaply (deleting a gathering, discarding a draft), and an Undo toast after a delete. Removing a model was the audit's Critical UX-003. [PRACTICE; audit]
- Drafts: edits are a draft until saved; the draft bar stays on screen (audit UX-009). An edit that changes nothing visible must not create a draft. [NEC]
- Building and campaign are different modes of one gathering. After the campaign starts, adding gear is a purchase at Bazaar prices and removing it is a sale; the screen must say so before the tap, not after. [NEC]

## 3. Choosing options

- Pickers, not bare `<select>`: each row shows name, cost and the rule text, untruncated (the owner dislikes cut text).
- Rows that break no rule come first; the rest follow under one heading with the reason in plain words, once. A reason every row would repeat ("6 spells; it should have 5") is shown once above the list (audit UX-023). [NEC]
- One effect line for the highlighted row: cost change, new total, and the rule it would break. [NEC]
- Compare: pin up to three weapons, spells or armours and see range, attacks, damage, hands and special side by side. Weapons differ by one number; a table shows it faster than reading ten rows. [NEC]
- Options the covenant forbids stay visible and disabled with the reason (audit UX-011). Hide only what is never legal (the Peddler as a hire). [NEC]
- Rule text opens in place on tap or keyboard (chips on the model card, 44 px toggle with `aria-expanded`). No hover-only text. [PRACTICE]
- Mana split: steppers per type with the remainder shown. Typed number fields corrupted values on Tab (audit UX-002). [audit]

## 4. Output, sharing, storage

- Print is the product: cards at 63 × 88 mm, 9 per sheet, plus a roster Sheet and a one-page List. A4 and Letter. A visible "Before you print" line (paper, margins None, scale 100%) because a scaled sheet ruins card size. [NEC]
- Save ink option for home printers: no banner splash, watermark or splotches; text stays black. [NEC]
- An over-budget or rule-breaking gathering still prints; the sheet should say it is not legal. [PRACTICE]
- Share link and backup store row keys, never names, so English and Spanish players can swap them. Import from the Companion App reports each value the 0.9 rulebook overrides. [NEC]
- Local storage first, no account needed; optional sign-in sync. Show unsaved and synced state in words. [PRACTICE]
- PWA, offline after first load, because game rooms and clubs have poor signal. [PRACTICE]

## 5. At the table (Play)

- One row per model: HP lost and restored, AP spent, activated, with 44 px targets and no confirm on a tap. [NEC]
- Next turn clears AP spent and activations and keeps HP (pp. 7–8). A model at 0 HP reads as Shattered in words (p. 10). [NEC]
- One mana dice counter per type for the whole gathering, starting at the leader's mana points; it is a shared pool, not per model (p. 7). [NEC]
- Rules open on tap from the same row; the screen stays awake while Play is open (Wake Lock, released when the tab is hidden). [NEC]
- Play state lives beside the gathering, never in it, so tallying HP cannot create a draft or change a share link. Reset game asks first. [NEC]

## 6. Accessibility and phones

- WCAG 2.2 AA. Known failures to keep closed: Library tile keyboard access (UX-001), scroll regions with no focusable content (UX-004), three contrast failures on paper-coloured text (UX-013).
- 44 px targets on touch (team choice; the WCAG floor is 24 px). No sideways scroll at 390 px or 320 px outside print previews.
- Dialogs and sheets close on Escape, outside click and a swipe down on touch, discard the pending choice, and return focus to the opener.
- Live region for totals and warnings that is not rebuilt on every redraw (audit UX-014).
- Blackletter only for titles. Names a player compares or types should be readable ("Vorgrim" read as "Uorgrim", UX-017).
- `prefers-reduced-motion` respected everywhere, not only in the select.

## 7. Anti-patterns

- Calling two different budgets by one name.
- Showing a modifier without the resulting number.
- Changing a player's choice silently to make the list legal.
- A confirm on every small edit; or no way back from a delete.
- The same warning in several places, or one sentence repeated on every picker row.
- Truncating rule text or names with an ellipsis.
- Guessed Spanish game terms where the Spanish book has one (see `i18n-es.md`).
- Hiding print behind a menu; scaling cards to "fit the page".

## Top 8 for this builder

1. Two clearly named budgets in one sticky bar, and the treasury after the campaign starts.
2. Model cards that fold to a stat row; leader pinned first.
3. Pickers ordered legal-first with an effect line and compare.
4. Warn with a page cite; never block; never fix silently.
5. Undo everywhere, confirm only for deletes, Undo toast after.
6. Print that is right at 100%: A4 and Letter, Save ink, three roster formats.
7. A Play view that survives a three-hour game on a phone.
8. Spanish that matches the Spanish rulebook word for word for game terms.
