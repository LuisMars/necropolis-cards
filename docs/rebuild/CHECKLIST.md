# web-next go-live checklist

Pass/fail gate the new UI (`web-next/`) must clear before it replaces `web/`. Every item is pass or fail with a concrete check. Page numbers are the printed pages of `WIP Necropolis Rules 0.9.pdf` (the Spanish book uses the same numbers). The English rulebook is official for rules; the official Spanish book decides Spanish wording only.

**How to read a row.** ID, the check, how to verify, `auto` (yes: a Playwright, node or grep test can decide it; no: a person looks), and `was` (the ID in the old docs, so nothing is lost).

**Verify shorthand.** `390` / `1280` = browser at that CSS width, EN and ES unless stated. `grep` = static check over `web-next/`. `unit` = node test over the engine or i18n. `e2e` = Playwright. Sample gatherings A (Black Cairn, 300 of 300, 0 problems), B (305, one problem) and campaign C come from `docs/builder/REVIEW-CHECKLIST.md` and `CAMPAIGN-CHECKLIST.md`; keep them as fixtures in `web-next/tests/fixtures/`.

**Was codes.** `R§n` = builder REVIEW-CHECKLIST section n. `C§n` = CAMPAIGN-CHECKLIST section n. `L1..L14, N1..N6, W1..W9, M1..M7, S1..S5, P1..P3, D1..D3` = CLARITY-RULES. `F#n` = final gate review finding n (2026-12-07). `OA` = owner asks 2026-12. `VT` = visual taste. `new` = no old equivalent. Where a was code and an ID here look alike (for example `N1`), the was column always refers to the old docs.

Items marked **(owner)** wait on an owner decision; record them as such, not as failures.

Hand-off: a failed item names the screen, the step and what was seen; screenshots at 1280 and 390, EN and ES, for Builder, picker, compare, Play, roster List, print queue, Campaign, wizard, Bazaar.

---

## A. Architecture and static checks

| ID | Check | Verify | Auto | Was |
|---|---|---|---|---|
| A1 | Exactly one stylesheet is loaded by `index.html`; no `<style>` blocks and no inline `style=` in shipped templates | grep `<link rel=stylesheet>` count 1; grep `style=` | yes | new |
| A2 | Exactly one components module defines every control (button, segmented, stepper, picker, dialog, toast, chip, stat strip); views import it, none re-implement a control | grep `createElement("button")` / `<button` outside the module | yes | new |
| A3 | No `<select>` element and no listbox/combobox substitute anywhere; model type, lair, covenant, move-to, hire, paper, language use segmented, picker or stepper | grep `<select`; e2e: `select` count 0 on every view | yes | R§4, OA, F#1, F#2 |
| A4 | No `window.confirm`, `alert` or `prompt` | grep | yes | R§6 |
| A5 | Every `border-radius` is 0 or absent and no corner is cut (no chamfer/octagon `clip-path`); no `50%`, pill or arch | grep `border-radius`; e2e computed-style sweep | yes | VT, OA |
| A6 | No `box-shadow` with a non-zero offset; no `transform` on `:active` or `:hover` to fake a press | grep `box-shadow`, `:active` | yes | VT, OA |
| A7 | No halftone, dot pattern, noise or repeating-gradient background | grep `repeating-`, `radial-gradient`, `background-image` (only rulebook art allowed) | yes | VT |
| A8 | No brown, sepia or tan in any colour token or hard-coded colour: no colour with hue 15-50 degrees and saturation above 15 percent; only one accent (blood red) | unit: parse custom properties and hex literals | yes | VT |
| A9 | Light theme only: no `prefers-color-scheme: dark`, no theme switch, no dark tokens | grep; Settings has no theme control | yes | OA, VT |
| A10 | `font-family` values are only Alegreya, Alegreya SC and the blackletter face; blackletter only on the big-name class | grep `font-family` | yes | OA, VT |
| A11 | No `text-overflow: ellipsis`, no clipped `nowrap` with `overflow:hidden` on content | grep | yes | L13, R§4 |
| A12 | Exactly one structural breakpoint (860 px); other media queries change only a type size or gap | grep `@media` | yes | L2 |
| A13 | Exactly one fixed or sticky element exists, the top header (dialogs and toast excepted); no bottom bar, no sticky jump row, no sticky second row | e2e at 390 and 1280 over every view: count computed fixed/sticky = 1 | yes | OA, VT, L3, F#8 |
| A14 | `<main>` is at most 72rem wide and centred; text fields at most 34rem; paragraphs at most 36rem | e2e bounding boxes at 1280 | yes | L1 |
| A15 | The rules engine (`web/js/builder/`) is reused or its test suite passes against `web-next/`: `npm test` green | run `npm test` | yes | R§12 |
| A16 | No UI string is typed in capitals; capitals come from CSS. Blackletter titles are Title Case, never ALL CAPS | unit: scan i18n for all-caps words except stat codes | yes | W5, CLAUDE.md |
| A17 | No typed glyph carries status (warning sign, check mark, arrows); icons are drawn SVG plus words | unit: scan i18n and templates for U+26A0, U+2713, U+25B2, U+25BC | yes | S4 |
| A18 | No em dash (U+2014) and no dash used as an empty value in UI text, EN or ES | unit: scan i18n and rendered text of every view | yes | D1, N6, F#16, F#18 |
| A19 | Every count goes through `plural()` with one `one|other` label; no `(s)`, no `Count1`/`CountN` key pairs, no ternary in a sentence | unit + grep | yes | W6, F#16 |
| A20 | No duplicate i18n keys with the same meaning; every key used is defined and every key defined is used | unit | yes | W1 |
| A21 | Saves, share links and exports hold row keys only (no item names) | unit: round-trip, scan JSON | yes | R§8 |
| A22 | Game data matches the book: budgets 300 / 350 / 500; 3 leaders; 10 minion rows; 10 melee, 3 ranged, 6 colossal weapons; 4 armours; misc equipment; 10 basic leader traits, 13 Wretched, 5+5 covenant traits, 19 spells (pp. 17-41) | unit against built `data.json` | yes | R§1, C§1 |
| A23 | Campaign data matches the book: improvement limits (AP +1, Move/Violence/Ranged +2, HP +5), maladies, victory rewards, minor treasures I-X, greater I-X, 12 ambitions with goals, 10 lair upgrades at 50, Bazaar prices, Alchemy 10, 4 sellswords (pp. 65-76) | unit | yes | C§1 |
| A24 | Rulebook beats Companion App: Sluglike Amalgam half, Fulminate 3 inch / 3, Necromantic Remnant has Beast, Gigantic Horror Colossal only, Dual Massive Weapons 2/4 at 40 | unit | yes | R§1 |
| A25 | `web-next/` has no import of `web/` css or component files; deleting `web/` css leaves the app intact | grep imports | yes | new |

## B. Visual identity

| ID | Check | Verify | Auto | Was |
|---|---|---|---|---|
| B1 | Palette is ink black, bone/off-white and cool greys with at most one accent (blood red) | screenshot review plus A8 | no | VT |
| B2 | Exactly one filled (solid) action per view, dialog or wizard step: the main next step. A destructive confirm in a dialog is the only other filled control | e2e: per view count solid-background buttons = 1 | yes | C1, OA, F#9 |
| B3 | Selected tab, segmented option, chip, count and cost badge are NOT filled blocks; selected = bone bar or ink line under, hover = grey bar | e2e: computed background of selected tab equals page | yes | C1, VT, OA |
| B4 | Tab-like controls (view tabs, sub-nav, segmented) share one selected style | screenshot review | no | R§13 |
| B5 | Blackletter appears only on big names (card name, banner, view title, open model name); never on buttons, labels, stats, table cells, toasts | e2e: collect blackletter elements, assert font-size at least 20 px | yes | OA, A10 |
| B6 | Alegreya for body text and numbers; Alegreya SC for small-caps labels (stat labels, section headings) only | e2e computed fonts | yes | L14, OA |
| B7 | At most three text treatments per row: name (display), numbers (bold lining), notes (text face) | screenshot of folded row and open card | no | L14 |
| B8 | Rulebook art (banner splash, stat frames, watermarks, splotches) is sparing: at most one decorative image per screen region, none behind body text, none on dialogs and pickers | screenshot review | no | OA |
| B9 | Every rulebook image is clean-alpha: no white or grey halo, no painted-white box on the light page at 1x and 2x | screenshot of each art placement, zoom 300 percent | no | OA, VT |
| B10 | Not brutalist: no heavy border on every element; 1 px rules, 2 px only on the selected tab bar and focus ring; no offset shadow | screenshot review plus A6 | no | VT, OA |
| B11 | Corners are square (no chamfer, no octagon); no rounded corner, pill, arch, headstone or circle on any control, chip, tab, checkbox, radio, toast or dialog | e2e computed radius sweep plus screenshot | yes | A5, OA |
| B12 | No ornament without information: no meter beside a number that already says it | screenshot review | no | D2 |
| B13 | Checkboxes and radios are themed, square, 44 px target | e2e bounding box and radius | yes | OA |
| B14 | Info and problem callouts are themed and tell apart by drawn icon plus word, not colour | e2e: callout has svg and text label | yes | OA, S4 |
| B15 | Focus ring sits inside the control (inset ring), never a second box outside its frame; no double border | screenshot with keyboard focus on search field, covenant choice, tab | no | F#26 |
| B16 | Dialogs: square frame, no notch at the corners; every confirm has a title; danger button is red-filled and its label does not touch its edges | screenshot of Delete gathering | no | F#25 |
| B17 | Stat strip is a grid of equal columns, label over value, centred, in one order everywhere (AP, Move, Violence, Ranged, HP; Mana, Spells for leaders): open card, folded row, Play, picker preview | e2e: column widths equal within 1 px | yes | L8, OA |
| B18 | Stat labels are at least 11 px on phone | e2e computed size at 390 | yes | F#27 |
| B19 | Header title is optically centred at 390 and 1280 and does not hug the menu or the totals | screenshot review | no | OA |
| B20 | Status never by colour alone: locked, over, owned, completed, warning each carry a drawn icon plus a word | e2e: state element contains svg and text | yes | S4, R§12, C§18 |

## C. Layout and navigation

| ID | Check | Verify | Auto | Was |
|---|---|---|---|---|
| C1 | Navigation has four clearly distinct levels: (1) section in the header, (2) view tabs in a gathering (Gathering, Campaign, Roster, Play), (3) sub-tabs or folds in a view, (4) segmented options in a panel | screenshot at 1280 and 390; e2e: levels differ in size or weight | no | OA |
| C2 | Sub-navigation uses links or tabs with `aria-current`; one `h1` per view | e2e | yes | R§13, UX-015, UX-024 |
| C3 | Header at 390 is clean: brand, current section, one totals chip, one menu button; title not wrapped or clipped; at most 4 targets | screenshot EN and ES; e2e: height at most 56 px, scrollWidth equals clientWidth | yes | OA, F#8 |
| C4 | The single header holds the totals (obols spent of limit or treasury, models, problems) in one place, same on phone and wide | e2e: totals inside header on every gathering view | yes | L3, R§5, OA |
| C5 | A figure appears once per screen: the spent total is not repeated in head, strip or problem text | e2e: occurrences per view = 1 | yes | L4 |
| C6 | First model top is at most 240 px from the top at 390 and at most 260 px at 1280 (list present, no model open) | e2e: first model `boundingBox().y` | yes | L5, F#8 |
| C7 | Gathering head is two lines: name, then one summary line under it; the summary does not sit beside the buttons and takes at most 2 lines in ES | e2e at 390 and 1280 | yes | L5, F#29 |
| C8 | Problems open below the head, not inside its row; the name keeps its width | screenshot with problems open | no | F#29 |
| C9 | Add a model is a visible button (not a select) in the first screen, same place on phone and wide | e2e: in viewport at 390 and 1280 | yes | L5, L11 |
| C10 | Wide: folded rows form a column at the left, the open model fills the rest, one open at a time; phone stacks with the same reading order | e2e at 1280 and 390 | yes | L6, L11 |
| C11 | Card actions (move, duplicate, remove) are one menu at the card head; no footer row of buttons | e2e | yes | L9 |
| C12 | No sideways scroll at 390 and 320 on any view (Builder, picker, Campaign, wizard, Bazaar, Play, Roster, Library, Settings), EN and ES; allowed only inside compare table, print preview, battle-log table | e2e: scrollWidth <= innerWidth | yes | L13, R§12, F#4 |
| C13 | Reading order is the same on phone and wide: title, summary, list, open editor | e2e: DOM order | yes | L11 |
| C14 | Buttons in one row have the same size (equal height; equal width in a button group) and optically centred labels and icons (content centre within 1 px of box centre) | e2e: range centre per button | yes | OA |
| C15 | Icon-only buttons share the box of labelled ones, icon centred, with `aria-label` | e2e | yes | OA, C§18 |
| C16 | Dialog and sheet actions are centred | screenshot | no | F#11 |
| C17 | Wide picker is at least 60rem wide with option numbers as table columns and the rule text the last, widest column; phone picker is full screen | e2e at 1280 and 390 | yes | L10 |
| C18 | Print view is one strip of controls at most 70rem wide, then the page; preview starts at most 340 px from the top at 1280 | e2e | yes | L12 |
| C19 | A folded row with a problem keeps one height (at most 88 px) with the count on line 1; columns stay in step | e2e: row heights | yes | F#24 |
| C20 | Open card is one column: name, cost sum line, then sections in rulebook order each with a heading | e2e: heading order | yes | L7 |
| C21 | Wide Play shows two columns of stat-strip rows with controls under the strip | screenshot at 1280 | no | F#21 |
| C22 | Update notice and any floating notice never cover a card or control | screenshot | no | F#20 |

## D. Builder

| ID | Check | Verify | Auto | Was |
|---|---|---|---|---|
| D1 | Gathering A loads and totals exactly 300 (60, 110, 85, 45), 0 problems | e2e or unit | yes | R§2 |
| D2 | Gathering B totals 305 with one problem (over the 300 budget by 5), nothing else | e2e | yes | R§2 |
| D3 | Problems warn, never block; each names the model and item, gives both numbers, cites its page when it is a rule, and jumps to the item | e2e: click go-to, target visible and focused | yes | R§2, M1, W4 |
| D4 | "Go to problem" works when the faulty model is folded: unfolds the row, scrolls to the item; the head problem link stays whether rows are folded or not | e2e: fold all, click | yes | F#3 |
| D5 | Model type changes on an open card (Revenant to Lich): 4 mana, Summon + 3; warns on Shield, "2 spells; should have 4", "3 mana of 4"; gear and traits kept | e2e | yes | F#1, R§3 |
| D6 | Pick from the lair table and the Edit gathering sheet (name, covenant, lair) work and are visible | e2e | yes | F#2 |
| D7 | Leader counts: Studious "2 spells; should have 3"; Sorcerous Talent "3 mana of 4"; a Revenant never exceeds 4 spells or 4 mana (p. 30) | unit | yes | R§2 |
| D8 | Miserly: budget 350, deployment limit stays 350 (p. 31); the 300 budget is never labelled "deployment limit" | unit + e2e label | yes | R§2, R§5 |
| D9 | Lich with Shield or Heavy Armour warns; Ascended Undead with a Blade warns; Great Weapon + Blade no hands warning; shield with only two-handed weapons warns | unit | yes | R§2 |
| D10 | Leader with basic + covenant + 2 more traits warns (p. 17); Wretched Undead 2 traits total (p. 24); Recusant Maleficar rules (p. 22) | unit | yes | R§2 |
| D11 | Sellswords never count toward deployment; two fielded warn (p. 74); inactive models leave the fielded value; over 350 warns; limit never above 500 | unit | yes | R§2, C§3 |
| D12 | Covenant cascade: A to Crescent of Mourn makes Ealdor, Tall, Scrap Plasm with new stats; to Crawling-Dark flags Tall and Archer; to Wretched Undead flags only the two covenant traits; nothing deleted silently | unit + e2e | yes | R§3 |
| D13 | Remove Combatant: Violence shows 5+ and the missing-trait problem appears; Violence and Ranged always show the target ("6+") | unit | yes | R§3, R§4 |
| D14 | Each stat can show its sources (base, keyword, trait, lair, campaign) on tap | e2e | yes | R§4 |
| D15 | Folded model rows are an aligned stat table: name, type, five stat cells, cost, problem count; cells align down the list on phone and wide with equal column widths | e2e: cell x equal across rows within 1 px | yes | OA, R§5, L6, L8 |
| D16 | Open card top shows the cost sum (type + weapons + armour = total obols); folded row shows the total only | e2e | yes | N3 |
| D17 | Trait, spell and gear chips are 44 px buttons with `aria-expanded`; tap, Enter or Space opens rule text in place headed "term, kind, cost" | e2e | yes | R§4, S1 |
| D18 | Every item name, stat label, keyword and number label (Damage, Channel, Armour) unfolds its rule in place | e2e: sample 20 terms | yes | S1 |
| D19 | Chips and rows show cost with unit ("Blade, 10 obols") | e2e | yes | N1, F#17 |
| D20 | Add a model lists legal types first and rule-breakers last with one reason (Cairn-born only allows Bone models), costs with unit | e2e | yes | F#12, F#17 |
| D21 | Removing a trait after the campaign starts warns that traits cannot be removed (p. 17) | e2e | yes | R§6, C§2 |
| D22 | Mana changes Bone 3 to 2 to 3 by keyboard; stored split is never "20" (UX-002); unassigned mana is stated in words | e2e | yes | R§12, N2 |
| D23 | Limits read used of limit, then what is left or over in words | e2e | yes | N2 |
| D24 | An unnamed gathering shows a readable placeholder, never clipped; the sample gathering has a real name | e2e | yes | F#31 |
| D25 | Effective stats (campaign changes included) are equal in builder, Play and Roster | e2e | yes | C§17 |

## E. Picker

| ID | Check | Verify | Auto | Was |
|---|---|---|---|---|
| E1 | Every picker row shows name, cost with unit and the FULL rule text; nothing cut with an ellipsis in picker, Library or compare | e2e: scrollHeight equals clientHeight | yes | OA, R§4 |
| E2 | Legal options first; rule-breakers last under one heading ("Would break a rule") each with one reason | e2e: DOM order and heading | yes | OA, R§4, M3 |
| E3 | A reason shared by every broken row is shown once above the list, not on each row (trait picker with 2 basic traits; Familiar weapon picker) | e2e | yes | OA, M3, F#15 |
| E4 | A rule-breaker's reason is visible text on the row, not only a `title` tooltip | e2e | yes | M3 |
| E5 | The highlighted row shows the before/after effect line: cost change, new total, rule broken ("+20 obols. Total 320. Breaks a rule: ..." or "No change in cost. Total 345. Breaks no rule.") | e2e | yes | OA, R§4, L10 |
| E6 | Covenant-forbidden options are visible, disabled, with one plain reason | e2e | yes | R§4 |
| E7 | Compare: pin up to 3, a 4th is refused with a message; table shows hands, attacks, damage, range, special (weapons) or school, AP, channel, effect (spells); no repeated fact; one damage format | e2e | yes | R§4, F#30 |
| E8 | Picker has search, focus trap, closes on Escape and outside click, focus returns to opener, pending choice discarded | e2e | yes | R§7 |
| E9 | Picker closes on swipe down 60 px from the top of its scroll; scrolling a list does not close it | e2e touch emulation | yes | R§7 |
| E10 | Number pairs name both halves once with the rulebook's names | e2e | yes | N4 |
| E11 | Campaign pickers (recruit, buy, lair, hire, ambition model) use the same picker: legal first, default is the first legal row, never an illegal preselected row | e2e | yes | F#12 |
| E12 | After the campaign starts the picker section reads "Buy at the Bazaar" and the effect line shows obols paid and treasury after | e2e | yes | C§2 |
| E13 | No native dropdown, datalist or popup select opens from any picker | e2e | yes | A3 |

## F. Campaign (wizard, Bazaar, sellswords)

| ID | Check | Verify | Auto | Was |
|---|---|---|---|---|
| F1 | Before the start the Campaign view has one sentence, the obols that become the treasury (C: 25) and exactly one filled Start button | e2e | yes | C§2 |
| F2 | After the start the header shows the treasury, not "spent / 300"; starting is one Undo step; Discard takes it back | e2e | yes | C§2, C§14 |
| F3 | Miserly leader's 350 feeds the treasury; an imported built band can start at treasury 0 | unit | yes | C§2 |
| F4 | Changing a model's type after the start charges the price difference, says so before the tap, and is undoable | unit | yes | C§2 |
| F5 | Every buy, sale, hire, upgrade and payment appears under "Since the last battle" with a signed amount and moves into the next battle log entry | unit | yes | C§3 |
| F6 | Treasury can go below 0: nothing refused, one problem names the amount and how to fix it | unit | yes | C§3 |
| F7 | Hand edit of Treasury adds a "Manual change" line (old to new); blank keeps old value; Undo reverses | unit | yes | C§3 |
| F8 | Deployment: fielded count excludes reserve and sellswords; 350 + 50 per Dusty Crypts, Bell Tower, Build a Sanctuary, Inspire Fear, capped at 500 with one problem; base can be typed, blank returns to 350, 0 stays 0 | unit | yes | C§3 |
| F9 | After the battle opens the wizard without a draft; the first action makes one; a half-done sequence survives reload on the same step | e2e | yes | C§4 |
| F10 | Wizard shows "Step n of 5: name" on phone, Back / Next / Finish at 44 px, current step `aria-current="step"`, step line is a live region | e2e at 390 | yes | C§18 |
| F11 | Wizard has one filled action per step (its Apply or Roll and apply); Next is not filled and cannot skip an unapplied reward without saying so; Begin names its object | e2e | yes | F#9, W7 |
| F12 | Maladies: leader not Shattered says so; die 4 Ranged 7+ to 8+; Apply disabled until a stat is chosen; second Apply does nothing; die 1 eight times stops at HP 10; die 10 HP +1; Frail Reformation absorbed by minimum still counts (HP 16); die 7 offers only leader minor treasures | unit | yes | C§4 |
| F13 | Typed dice 0, 11, 4.5 or blank: Apply disabled or a plain message; nothing recorded; can be applied again | unit | yes | C§4 |
| F14 | Victory rewards: loss with dice 3 and 8 adds 31 and 1 roll; win with 10 and 6 adds 46 and 2 rolls; draw pays as win; changing Win to Loss after Apply says what stays | unit + e2e | yes | C§4 |
| F15 | Lair income once per Dank Culvert and Abandoned Mine; Purloiner (p. 25) pays the second die only if the first is at or under Move | unit | yes | C§4 |
| F16 | Treasure rolls left at Finish are named before Finish with correct plural, no em dash; Finish not blocked | e2e | yes | C§4, F#16 |
| F17 | Finish writes one log entry (date, scenario, result, obols added, purchases), clears next scenario, reopens the Alchemy Workshop; quick Log battle does not | unit | yes | C§4 |
| F18 | Discard sequence asks and says what was applied stays; after Finish models are restored to full HP in Play | e2e | yes | C§4 |
| F19 | Bazaar and Next scenario work with no sequence open, before the first battle too | e2e | yes | C§5 |
| F20 | Bazaar prices: buy Light Armour -20; sell Blade +5, Great Weapon +17, Heavy Armour +25, Claws and Fangs +2; Improvised Weapon free and restored to a model with no weapon; a beast's last weapon cannot be sold | unit | yes | C§5 |
| F21 | Recruit: Corpse Husk 50, Familiar 45; second Familiar warns; recruit list is legal first with the covenant reason lifted; Corpse Husk is never the default under Cairn-born | e2e | yes | C§5, F#12 |
| F22 | Forgotten Forge: Great Weapon 28, Heavy Armour 40, Blade 8, Crossbow 32, Wardart stays 5 (thrown is misc), Banner 20, minion price not discounted | unit | yes | C§5 |
| F23 | Treasures sell for 10 (minor, pots, potions) and 50 (greater); half-price gear sale and the gear stash are labelled app conventions, not rulebook rules | e2e | yes | C§5 |
| F24 | Soul Binder 50 returns the stat and removes the malady; Pilfered and Perfect Reconstitution not offered. Tomb Robber: roll then pay 30; only paying uses it up | unit | yes | C§5 |
| F25 | Alchemy Workshop hidden without the upgrade; with it one pot or potion for 10; a second refused until next Finish | unit | yes | C§5 |
| F26 | Stash rows keep treasure names whole (no mid-word wrap); "Move to" is a picker, under the name when narrow | e2e at 390 | yes | F#10, OA |
| F27 | The gathering has a visible Stash section; "go to problem" unfolds it when needed | e2e | yes | OA |
| F28 | Improvements ledger: base, each change with source and battle number, total; past a limit warns and names the source; a manual change needs model, stat, amount, reason | unit | yes | C§6 |
| F29 | Treasures go to any model or the stash; carry limits (leader 3 minor and 2 different greater; minion 2 and 1; Beast 0; pots count as minor) warn; greater roll shows two results | unit | yes | C§7 |
| F30 | Ambitions: "1 of 4 active, 3 completed"; + and - stop at goal and 0; Complete only at goal; rewards apply; every 5 completed offers a greater treasure; Undo of a completed ambition reverts all; duplicate sell chips can be told apart | unit + e2e | yes | C§8, R§13 |
| F31 | Lair upgrades: name, 50, full effect text, Buy once, Owned with Refund; bonuses leave at once on refund and the matching problem appears | unit | yes | C§9, C§12 |
| F32 | Sellswords: hire list shows both costs with unit; hired joins reserve with a Sellsword tag; two fielded warn; pay sheet asks pay or not pay, once per battle; free deploy when the opponent limit is 100+ higher; type fixed; left out of Improvements; Desperate Rabble is one row with one tracker | unit + e2e | yes | C§10, F#17 |
| F33 | A sellsword is disabled as a Bazaar buyer with the reason; Rabble counts as 3 figures and Play explains the count | e2e | yes | C§5, F#21 |
| F34 | Next scenario: roll or pick environment and victory conditions; omen row only when both agree; prefills next battle; Reroll omen only after Read the Omens | e2e | yes | C§11 |
| F35 | Campaign warnings never block (treasury below 0, over limit, past 500, two sellswords, five ambitions, treasure overload); mechanical refusals say why in one plain sentence (`role=alert`, page language) | e2e | yes | C§13 |
| F36 | Removing a model after the start names it, sends treasures and gear to the stash, writes a "dismissed" log line; uids never reused | unit + e2e | yes | C§12 |
| F37 | Removing a battle-log entry takes its reward obols off and keeps purchases consistent | unit | yes | C§12 |
| F38 | Next scenario rows, Bazaar rows and the Purloiner row do not wrap raggedly at 390; Bazaar subheads are clear | screenshot 390 | no | R§13 |
| F39 | A treasure owed by ambitions is not lost by reload; owed count never negative | unit | yes | C§8 |
| F40 | Printing the Campaign view prints the roster sheet with no app chrome; the roster compares fielded models only | e2e print emulation | yes | C§17 |
| F41 | Two-device sync: campaign state arrives whole; conflicts offer mine, theirs, keep both; an unsaved draft is not overwritten by a remote save or by another tab on the same origin | e2e two contexts | yes | C§16, R§8, F#unconfirmed |
| F42 | **(owner)** Sellsword treasures; Test the Limits for later recruits; repeating a completed ambition; Play feeding the wizard; which removals ask first | listed, not failed | no | C§7, C§8, C§15, C§20 |

## G. Play

| ID | Check | Verify | Auto | Was |
|---|---|---|---|---|
| G1 | Play opens from the view tabs and the header, in the same place as other views | e2e | yes | R§10 |
| G2 | Per model: HP down and up, AP spend and give back, Activated toggle; HP stops at 0 and max, AP at 0 and the model's AP; Ealdor starts HP 17 AP 2; 17 taps read Shattered in words | e2e | yes | R§10 |
| G3 | Next turn: turn +1, every AP restored, nobody activated, HP unchanged; "n of total activated" counts correctly | e2e | yes | R§10 |
| G4 | Mana dice: shared counter per keyword from the leader's split (A: Bone 3), use and gain a die, never below 0, unchanged by Next turn | e2e | yes | R§10 |
| G5 | Rules open on tap from a row; rows show the stat strip with effective values and the model's treasures, so a potion can be marked used | e2e | yes | R§10, C§15 |
| G6 | Wake lock held in Play, released on leaving or hiding, retaken on return; no error where unsupported | e2e with mocked API | yes | R§10 |
| G7 | Play has its own Undo (HP, AP, activated, mana, turn); Reset game asks, then turn 1 with full HP, AP and mana | e2e | yes | OA, R§10 |
| G8 | Play never creates a draft, changes the share link or the treasury; survives reload; a removed model leaves no ghost row | e2e | yes | R§10, C§15 |
| G9 | Play max HP and AP follow the campaign (Ealdor HP 18 after step 16; HP 10 with eight Frail) | unit | yes | C§15 |
| G10 | Reserve models are marked or left out of the "activated" count | e2e | yes | C§15 |
| G11 | At 390 Play has no sideways scroll; HP and AP controls wrap under the strip; Activated and + never clipped; mana minus and plus stay paired | e2e at 390 EN and ES | yes | F#4 |
| G12 | **(owner)** Play controls are 44 px; whether Next turn is the one filled action | e2e + owner | no | OA |

## H. Roster and print

| ID | Check | Verify | Auto | Was |
|---|---|---|---|---|
| H1 | Roster offers Sheet, List and Cards as a 44 px segmented control | e2e | yes | OA, R§9 |
| H2 | Paper A4 and Letter as a segmented control ("Carta" in ES); Letter centres the 3 x 3 grid of 63 x 88 mm cards with 13.45 mm side and 7.7 mm top/bottom margins | e2e PDF measure | yes | R§9, F#19 |
| H3 | "Before you print" is visible without opening anything and names the paper, margins None, scale 100 percent | e2e | yes | R§9 |
| H4 | Save ink: no banner splash, watermark or splotches, title black on white; frames and text unchanged; survives reload; works in Sheet, List, Cards, the Roster Cards preview and the queue | e2e: PDF pixel darkness; titles visible | yes | R§9, F#5 |
| H5 | Print output of Sheet, List, Cards, queue, both papers and Save ink is identical to the old app: render the same fixtures in `web/` and `web-next/` and compare PDFs (page count, `pdftotext`, pixel diff) | script with Playwright PDF | yes | OA |
| H6 | Printed output has selectable text, no app chrome, text never cut and never under 6 pt; a card prints the same alone or in a mixed queue | e2e print + `pdftotext` | yes | R§9, P3 |
| H7 | List: gathering A fits one page, one row per model with PA, M, Violence, Ranged, HP, cost, gear | e2e PDF | yes | R§9 |
| H8 | Sheet with tracking boxes leaves about 1.5 mm between the HP box row and the Special Rules heading; battle log paginates | e2e PDF | yes | R§9, F#14 |
| H9 | One cost per model on every format (Sheet, List, builder agree); header figures named as on screen | e2e | yes | F#13, N5, P2 |
| H10 | Paper labels equal screen words ("Deployment limit" only for 350); legend lists every symbol on the page; a legal gathering prints no validity line, an illegal one prints one line and still prints | e2e | yes | N5, P1, P2, S3, R§9 |
| H11 | Campaign changes print with source and words; effective stats print (Archer Ranged 6+, HP 11) | e2e | yes | C§17 |
| H12 | Roster Cards shows Paper, Save ink and Print options | e2e | yes | F#31 |
| H13 | Print preview cards stay readable on phone after scale to fit | screenshot 390 | no | R§13 |
| H14 | **(open)** Cards and roster printed on paper once at 100 percent | physical | no | R§9 |

## I. Library and print queue

| ID | Check | Verify | Auto | Was |
|---|---|---|---|---|
| I1 | Library lists all card categories with search; tiles add to the queue by keyboard; the printed-count mark is labelled | e2e | yes | R§12, UX-001, R§13 |
| I2 | Library count and header count use one unit and agree | e2e | yes | F#31 |
| I3 | Queueing the same gathering twice does not double cards; "Add cards to queue" is a plain button of the same family as others | e2e | yes | R§13, UX-010, F#11 |
| I4 | Library / Print queue switch is a 44 px segmented control; queue scrolls by keyboard, not clipped on phone | e2e at 390 | yes | OA, UX-004 |
| I5 | Empty queue says what belongs here and the one action that fills it | e2e | yes | M6, F#31 |
| I6 | Clear queue is undoable | e2e | yes | W2, OA |
| I7 | Queue cards render Save ink the same as the Roster preview | e2e | yes | F#5 |
| I8 | Card art loads lazily: opening Gatherings fetches no card-art PNG or watermark until a card preview shows | e2e network log | yes | F#22 |
| I9 | Library card rule text is complete, never cut | e2e | yes | R§4 |

## J. Settings, import, share, dialogs, first visit

| ID | Check | Verify | Auto | Was |
|---|---|---|---|---|
| J1 | First visit with empty storage lands on a new gathering with one line saying what the app is, covenant choices as segmented buttons and exactly one filled Start button; at 390 the form fits above the fold | e2e fresh context | yes | OA, R§6, F#23 |
| J2 | After Start no picker opens by itself; the empty list shows a visible Add a model button | e2e | yes | F#23 |
| J3 | Undo exists in builder, campaign and Play: button and Ctrl/Cmd+Z; Ctrl+Z in a text field undoes typing only; 50 steps; every campaign action is one step; undo after Finish reopens the sequence; Save keeps Undo | e2e | yes | OA, R§6, C§14 |
| J4 | Edits make a draft; a no-op makes none; Unsaved, Save, Discard, Undo are in the header or page flow (not a second fixed bar); Discard asks first | e2e | yes | R§5, C§14 |
| J5 | Remove model asks in the themed dialog, names the model and what goes to the stash; Undo returns it with gear | e2e | yes | R§6, M5 |
| J6 | Delete gathering asks (name and size in the sentence, button names action and thing), then an Undo toast of about 10 s restores gathering and campaign | e2e | yes | R§6, M5 |
| J7 | Small edits never ask; removing a log entry, dropping an ambition, Refund and Undo of a completed ambition are undoable with Undo visible right after | e2e | yes | R§6, C§14 |
| J8 | Every dialog and sheet closes on Escape, outside click and swipe down 60 px; focus returns to the opener; the share menu closes on Escape | e2e | yes | R§7 |
| J9 | Cancel has focus on a destructive confirm | e2e | yes | M5 |
| J10 | Status messages go to the toast, not a sticky line in the head: after an action, switching view or language leaves no old message | e2e | yes | OA, M7, F#7 |
| J11 | Toast auto-dismisses, is announced politely, offers Undo where it can, stops motion under reduced motion, and is in the current language | e2e | yes | R§12, F#7 |
| J12 | A refused or failed action gives one plain sentence (what happened, what is safe, next step) in the page language; no raw parser text, no build commands | e2e | yes | M4, R§8 |
| J13 | Reload keeps the gathering, its draft and Play state | e2e | yes | R§8 |
| J14 | A share link in a private window opens the same gathering; made in EN opens in ES | e2e two contexts | yes | R§8 |
| J15 | Backup export then import round-trips unchanged; a broken file gives a themed message and imports nothing; import never overwrites without asking | e2e | yes | R§8, OA |
| J16 | Companion App import of `tests/fixtures/companion-export.json` gives 6 models under Cairn-born and reports values the 0.9 book overrides | unit | yes | R§8 |
| J17 | Sync: two browsers, a saved edit appears on the other, an unsaved draft is not overwritten, sign-out keeps local data, wrong-password error is plain; text says "gathering", never "warband" | e2e or manual | no | R§8, F#16, F#19 |
| J18 | Settings has language (EN / ES segmented), paper, save ink, sync, storage warning, install help; no theme choice and no select | e2e | yes | OA, A9 |
| J19 | Update notice shows only when a newer worker waits and clears after Update; not on a fresh install | e2e | yes | F#20 |
| J20 | Every confirm (Delete gathering, Reset game, Discard, Remove) has a title, names the thing and what is lost | e2e | yes | M5, F#25 |

## K. Words and numbers

| ID | Check | Verify | Auto | Was |
|---|---|---|---|---|
| K1 | No bare figure: every number has its unit ("10 obols") or sits under a column head; chips, add-model list, hire list, Bazaar chips, deployment checklist, Play weapon and spell lines, Compare range (inch mark) | e2e: scan text nodes for a digit run without unit or head | yes | N1, F#17 |
| K2 | A limit reads used of limit, then left or over in words ("345 of 300 obols, 45 over") | e2e | yes | N2 |
| K3 | A change is signed (+10 obols, -5 obols); a total is not; zero cost is "free", never 0 and never a dash; an absent value is "none" | e2e | yes | N6, F#18 |
| K4 | Target numbers carry "+" and the stat name ("Violence 6+") | e2e | yes | N4 |
| K5 | One name per figure on screen and on paper (Obols spent, Model value, Deployment limit, Treasury); two quantities never share a label | unit: glossary vs rendered text | yes | N5 |
| K6 | One verb per meaning: Remove, Delete (saved gathering), Discard (unsaved), Clear (empty list); same in ES | unit: glossary | yes | W2 |
| K7 | Rule breaks are "problems" everywhere (no "warning"); Blood, Bone, Plasm are "Keyword" (no "AFF"); app words (roster, fielded, deploy, markets) are not game terms | grep i18n | yes | OA, W1, W8 |
| K8 | Sentences at most 20 words, active, present tense; a hint at most two sentences | unit: word count over i18n | yes | W3 |
| K9 | A rule claim cites its page as "(p. 72)" or "(pp. 74-76)", with a space, in EN and ES; app conventions say so in their first words | unit: regex | yes | W4 |
| K10 | A button is a verb plus object; no bare "OK", "More", "Add...", "Begin", "Claim it", "Pick one" | unit: denylist | yes | W7, F#9, F#16 |
| K11 | A problem sentence says what is wrong with both numbers and how to fix it when not obvious | review of 20 sentences | no | M1, M2 |
| K12 | Empty states say what belongs here and the one action that fills it ("None yet", "No battles yet." gone) | e2e | yes | M6, F#31 |
| K13 | Official names only for models, traits, spells, weapons, treasures; free text only for gathering and model names | unit | yes | S5 |
| K14 | Plurals correct in EN and ES ("1 minor treasure roll left", "1 mercenario desplegado") | e2e | yes | W6, F#16 |
| K15 | Abbreviations only in a table head or stat cell and only the rulebook's; a legend names each one printed (CH) | unit | yes | S2, S3 |
| K16 | Zero changes are omitted ("Treasury 5 obols, +0 obols added" is gone) | e2e | yes | F#16 |
| K17 | One format for paired figures (1/3) in picker, list, compare | e2e | yes | F#30 |
| K18 | UI says "gathering", never "warband" | grep | yes | F#16 |

## L. Spanish

| ID | Check | Verify | Auto | Was |
|---|---|---|---|---|
| L1 | Every EN key has an ES value; no ES value equals EN unless a proper name; the EN/ES switch changes all text including toasts and status, updates `<html lang>`, keeps state | unit + e2e | yes | R§11, F#7 |
| L2 | Spanish game terms match the official Spanish book (Séquito, óbolos, Guarida, Mercados, Remienda Almas, Saqueador de Tumbas, step and malady names, ambitions, lair upgrades, treasures, sellswords) | unit against `research/i18n-es.md` | yes | R§11, C§19 |
| L3 | Strip labels are the book's: PA, M, Violencia, A Distancia, HP; "Movimiento" never appears in a strip or the List header; nothing clipped at 390 | e2e at 390 ES | yes | F#6, R§11 |
| L4 | Minion is "Secuaz" not "Esbirro"; Shattered "Hecho añicos"; Fly "Volar" with one spelling; "Palabra clave"; "problemas" | unit denylist | yes | R§11, OA |
| L5 | Paper size reads "Carta" in ES, in the option and the print hint | e2e | yes | F#19 |
| L6 | **(owner)** Séquito used consistently, "banda" never; "Tesorería", "Sin asignar", "En reserva" confirmed | unit + owner | no | F#19, C§19, OA |
| L7 | Diacritics and punctuation (á é í ó ú ñ ¿ ¡) render in Alegreya, Alegreya SC and the blackletter face | screenshot ES | no | R§11 |
| L8 | Spanish at 390 and 320: nothing clipped (search placeholder, List headers, picker rows, header, stat strips); "Hoja de Séquito" tab does not wrap to 2 lines | e2e: scrollWidth sweep | yes | R§11, F#8 |
| L9 | Spanish is written, not mapped: no "Copiar copia"; book abbreviations; same facts as EN | review of 30 strings | no | W9 |
| L10 | Update notice, status and toasts never stay English after switching language | e2e | yes | OA, F#7 |
| L11 | Rules strings carry the same numbers and page cites in ES as in EN | unit: digits equal across languages | yes | OA |

## M. Accessibility

| ID | Check | Verify | Auto | Was |
|---|---|---|---|---|
| M1 | Every interactive target is at least 44 x 44 px at 390 and 1280 (Add, Remove, share and import links, chips, checkboxes, steppers, + and - on ambitions, log row cross) | e2e bounding-box sweep | yes | R§12, C§18 |
| M2 | Text contrast at least 4.5:1 and UI borders and icons 3:1, including footer notes, meta text, disabled reasons, toast, callouts, treasury chip | e2e axe-core `color-contrast` + unit on tokens | yes | R§12, OA |
| M3 | Whole app by keyboard with a visible focus ring; skip link works; brand links home; folds open with Enter and Space | e2e keyboard walk | yes | R§12, C§18 |
| M4 | Every control has an accessible name | e2e axe-core | yes | C§18 |
| M5 | Totals and problems are announced via a live region that is not rebuilt on each redraw | e2e: node identity stable | yes | R§12, UX-014 |
| M6 | Focus stays on the control after a redraw and returns to the opener after a dialog | e2e | yes | C§18, R§7 |
| M7 | `prefers-reduced-motion` stops toast, sheet and fold motion | e2e emulate | yes | R§12 |
| M8 | Names read right by a screen reader ("Vorgrim", not "Uorgrim") | manual | no | R§12 |
| M9 | One `h1` per view, headings in order, landmarks (header, main, nav) | e2e axe-core | yes | UX-024 |
| M10 | Zoom 200 percent at 1280 keeps header, picker and actions usable | screenshot | no | new |
| M11 | Native popups (date input) do not break the light theme | screenshot | no | R§13 |
| M12 | Locked chip has a glyph and a word, not colour alone | e2e | yes | R§12 |

## N. Performance, quality and PWA

| ID | Check | Verify | Auto | Was |
|---|---|---|---|---|
| N1 | No console errors or warnings (page errors, failed requests, module warnings) on any view, EN and ES, through sample A and campaign C | e2e console listener | yes | R§12, C§18, OA |
| N2 | `npm test` and the UI test suite pass | run | yes | R§12 |
| N3 | First Gatherings load transfers at most 1.5 MB (art lazy, fonts woff2 subset, watermark not on first paint); FCP under 1.5 s throttled | e2e performance + network | yes | F#22 |
| N4 | Fonts are woff2 only, subset to Latin plus Spanish; blackletter loads only where used | e2e network | yes | F#22 |
| N5 | Add model, open card and open picker respond in under 100 ms with 4x CPU throttle | e2e trace | no | new |
| N6 | PWA installs: valid manifest with icons and maskable icon, `start_url`, `display=standalone`; service worker registers | e2e / Lighthouse | yes | new |
| N7 | Works offline after first load: reload offline shows the gathering, builder, picker and Library with images and fonts | e2e offline | yes | R§8 |
| N8 | Service-worker version bumps with each build; update flow has no stuck waiting worker (single-tab repro) | e2e | yes | F#20 |
| N9 | **(open)** Install prompt tried on real Chrome Android and iOS Safari | manual | no | R§13 |
| N10 | Opening `web-next` over an existing `web` profile keeps every gathering and campaign (same storage schema) | e2e: seed old storage | yes | new |
| N11 | Old share links and URL paths still work or redirect | e2e | yes | new |
| N12 | Deploy to sitekeeper only when the owner asks; a green GitHub Pages run does not update the live site | process | no | R§14 |
| N13 | Housekeeping: stray `Done.` file and `docs/ui-audit/` handled; `output/` PDFs rebuilt only when asked | git status | no | R§13 |

---

## Summary

| Section | Items | Auto |
|---|---|---|
| A Architecture and static | 25 | 25 |
| B Visual identity | 20 | 10 |
| C Layout and navigation | 22 | 17 |
| D Builder | 25 | 25 |
| E Picker | 13 | 13 |
| F Campaign | 42 | 40 |
| G Play | 12 | 11 |
| H Roster and print | 14 | 12 |
| I Library and print queue | 9 | 9 |
| J Settings, import, share, dialogs, first visit | 20 | 19 |
| K Words and numbers | 18 | 17 |
| L Spanish | 11 | 8 |
| M Accessibility | 12 | 9 |
| N Performance, quality and PWA | 13 | 9 |
| **Total** | **256** | **224** |
