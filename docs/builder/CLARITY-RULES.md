# Owner decisions (2026-12-06)

- Blood, Bone and Plasm are labelled "Keyword" everywhere (Spanish "Palabra clave"). The cards' "AFF" and "AFIN" labels go.
- Rule breaks are called "problems" everywhere. "Warnings" goes.

These override any contrary wording below.

---

# Necropolis builder: layout and clarity rules

Written 2026-12-06 from a third comparison with the Sword Weirdos builder (SW). SW sources: `design/DESIGN.md` (core principles, D5 to D16), `design/css/app.css`, `REVIEW-CHECKLIST.md`, `D5-BRIEF-NOTES.md`, `research/`. Necropolis sources: `web/js/`, `web/design-v5.css`, `web/styles.css`, and the screenshots named in each rule (session scratchpad `shots/`).

How to use it: each rule is pass or fail. "Good" and "Bad" are real Necropolis strings or screens, with file and line. A rule with only a "Bad" has no good case in the app yet. Paths are relative to `web/` unless they start with `docs/`. Line numbers are from commit 8036c48.

Rules source for wording: the English rulebook is official. The official Spanish book decides Spanish wording only.

Pixel values marked "shot" were read from a screenshot, not from a browser. Measure them again before a ticket closes.

Sections: A Layout (L1 to L14), B Numbers (N1 to N6), C Words (W1 to W9), D Messages (M1 to M7), E Terms and symbols (S1 to S5), F Print (P1 to P3), G Ornament (D1 to D3). 47 rules.

---

## A. Layout

SW reference values, for comparison (all from `design/css/app.css`):

| Item | Sword Weirdos | Necropolis today |
|---|---|---|
| Page width | `main` max 72rem (1152 px), 2rem side padding from 861 px (:104, :528) | `main` max 1520 px (design-v5.css:63); at 1280 px the content is 1232 px wide |
| Structural breakpoints | one: 860 px (:282). Three small type tweaks at 480, 389, 379 | five: 480, 540, 720, 900, 1080 (design-v5.css:241, 248, 417, 429, 654) |
| Totals | one bar, fixed to the bottom, as wide as the sheet, cells 3.25rem high (:183-185) | sticky bar at the top, 48 px (design-v5.css:1095-1097), and the same figures again in the head |
| List and editor, wide | open model: card `minmax(0,23rem)` + editor `1fr`, gap 1rem, card sticky (:123-124). Closed models: 2 columns of 22rem (:484) | cards `minmax(0,1fr)` + rail 260 px, gap `--s5` (styles.css:372). Every card is an open editor |
| First model on the first screen | wide: top at 245 of 860 px. Phone: top at 225 of 844 px (shots `d-list.png`, `p-list.png`) | wide: 640 of 900 px. Phone: none in the first 800 px (shots `ui-vellum-1280-builder.png`, `ui-vellum-390-builder.png`) |
| Picker, wide | `min(88rem, 100vw - 1.5rem)` by `100dvh - 1.5rem`; table + preview pane `minmax(19rem,25rem)` (:203, :212) | 680 px wide, at most 86vh or 820 px, one column (design-v5.css:484-493) |
| Phone chrome at the bottom | jump row 44 px + totals and nav in one bar, about 99 px (shot `p-list.png`) | draft bar about 56 px + nav 56 px at the bottom, plus the 48 px totals bar at the top: about 160 of 800 px (shot `cov-390.png`; design-v5.css:992, 1095, 1232) |
| Forms and text | first-visit form 34rem (:111), dialog text 36rem (:437), small dialog 40rem (:200) | name field 800 px wide at 1280 (shot `ui-vellum-1280-builder.png`) |

### L1. One sheet, one width
The builder is one sheet, at most 72rem (1152 px) wide and centred, with 2rem side padding from the wide breakpoint and 1rem under it. A text field is at most 34rem wide. A paragraph is at most 36rem wide. Only the print preview and the picker may be wider.
- Bad: `main{max-width:1520px}` (design-v5.css:63). At 1280 px the model name field is about 800 px wide for a name of 4 to 20 letters, and the cost sits 850 px from the chevron that folds the card (shot `ui-vellum-1280-builder.png`).
- Good: `.bd-fielded{max-width:52ch}` (design-v5.css:302) holds a measure.

### L2. Two layouts, one breakpoint
There is a phone layout and a wide layout, split at one width. Other media queries may change a type size or a gap, never the structure (columns, order, what is sticky).
- Bad: structure changes at 480, 540, 720, 900 and 1080 px. The rail leaves the side at 1080 (design-v5.css:654-656) but becomes the sticky jump row only at 540 (:665-671), so from 541 to 1080 px the model list is a static block above the cards.
- Good: the picker has one switch, full screen at 540 px and under (design-v5.css:532-537).

### L3. One totals bar, in one place, on every width
The totals bar is fixed to the bottom edge of the sheet on phone and on wide screens. Each cell is the number over its label. It holds, in this order: obols (spent of limit, or treasury), models, problems. Navigation on a phone is part of the same band, not a second band.
- Bad: the totals bar is sticky at the top (design-v5.css:1095-1096), the draft bar is sticky at the bottom (:992-993) and the phone nav is fixed under it (:1232-1235). On a 390 by 800 px phone three bands take about 160 px (shot `cov-390.png`).
- Bad: on a phone the warning count wraps under the bar's first line (shot `ui-vellum-390-builder.png`), so the bar is two lines high.
- Good: the bar's content is right: spent of limit, "Over" in words, models, problems with a triangle (builder-tab.js:806-823).

### L4. A figure appears once on a screen
A total is shown in the totals bar and nowhere else on the same screen. A section may show a figure only if the bar does not.
- Bad: on a first build "345 of 300" is in the bar (builder-tab.js:811), in the head as "Obols spent 345 of 300" (:912) and in the warning under it (messages.js:822). The model count is in the bar (:817) and in the head (:916).
- Bad: the Roster view shows the total four times: bar, head, the strip over the page, and the page (shot `es-list-1280.png`).
- Good: the Play view head shows only what the bar does not.

### L5. The list is on the first screen
With a gathering open, the first model starts at most 260 px from the top on a wide screen and at most 240 px on a phone. The head is two lines: the name, then one summary line ("Cairn-born, lair The Ossuary, deployment limit 350"). Covenant, lair, share and export are edited in one "Edit gathering" sheet that the name opens. The same sheet is the first-visit form.
- Bad: `gatheringHeadHtml` (builder-tab.js:896-960) puts the name, covenant select, lair field, lair roll, lair select, three figures, a hint, the warnings, Add cards to queue and Share or export above the first model: about 570 px on a wide screen, more than a screen on a phone.
- Good: the Campaign and Roster views already use a compact head (builder-tab.js:897-900, `full`).

### L6. A list of rows, and one open editor
A model is a folded row until the player opens it. One model is open at a time. Wide: the folded rows are a column 22 to 23rem wide at the left and the open model's editor fills the rest; the list stays in view while the editor scrolls. Phone: one column, the editor opens under its row. A folded row is at most 88 px high, so at least 5 fit on a 390 by 844 px phone under the head.
- Bad: every card is a full editor by default (`isFolded` is false until the player folds, builder-fold.js:26). A Skeletal Husk with one weapon takes about 390 px (shot `vellum-1280-scrolled.png`), so two models fit on a 900 px screen.
- Bad: the rail (styles.css:372, 260 px) repeats each name and cost that the cards already show.
- Good: the folded row has the right content: name, type, the five stats, cost, problem count (builder-tab.js:1150-1156).

### L7. The editor follows the book, in one column, with the sum on top
The open editor is one column. First line: name. Second line: the cost sum (N3). Then the sections in the order the rulebook builds a model, each with a heading on a rule. A section's rows span the editor's width: name at the left, cost in one right-aligned column, remove at the right edge. An empty section is one line with its add action ("Armour: none. Add armour").
- Bad: the lists are a wrapping row of boxes, each `flex:1 1 210px` (design-v5.css:440-441). Four boxes of about 220 px stand side by side, each with "None yet" and a dashed add button, about 160 px high when empty (shot `vellum-1280-scrolled.png`). Costs do not line up between boxes.
- Bad: the order in `ADD_LISTS` (builder-tab.js:1225-1231) is traits, spells, mana, weapons, armour, equipment. The model type, the choice that sets most of the cost, is a small select under the name (:1163-1167) with no heading.
- Good: one list per kind, each with its own add button under its items (builder-tab.js:1141-1144).

### L8. Stats are a grid of equal cells, the same everywhere
The stat strip is a grid of equal columns with the label over the value, centred, in the printed card's order (AP, Move, Violence, Ranged, HP, then Mana and Spells for a leader). The same grid is used on the open card, the folded row, Play and the picker.
- Bad: on a wide screen `.bd-stats` is a wrapping flex row (design-v5.css:221-222). Each column is as wide as its label, so "AP 2" is 16 px wide and "Violence 6+" is 60 px (shot `ui-vellum-1280-builder.png`). The grid exists only at 540 px and under (:883-884).
- Good: the phone grid, `repeat(5,minmax(0,1fr))` (design-v5.css:883).

### L9. Card actions are one menu at the head
Move up, Move down, Duplicate and Remove are one menu button at the right end of the card's head line. A card has no footer.
- Bad: three boxed buttons close every card (builder-tab.js:1173-1178), about 60 px of height each time, and Remove is the last thing in the reading order of every model.

### L10. The picker compares down a column
Wide: the picker is at least 60rem wide. The numbers of an option are table columns (weapons: Attacks, Damage, Range, Hands, Cost; spells: AP, Channel; armour: Armour, Cost) and the rule text is the last, widest column. The effect line and the close button are a fixed foot. Phone: full screen; each number is a label and value pair in the same fixed order on one line, and the rule text starts on its own line.
- Bad: the picker is 680 px on any wide screen (design-v5.css:484-485). A weapon is one run-on line, "Attacks 3 · Damage 1/3 · Range 1" · 1-handed +1 armour against Attack actions from melee weapons." (builder-picker.js:82-86, :290). The numbers of two rows do not line up, and the rule text starts in the middle of the line.
- Good: legal options first, "Would break a rule" grouped last with the reason on the row (messages.js:116; builder-picker.js:291-292).
- Good: the effect line under the list, "No change in cost. Total 345. Breaks no rule." (messages.js:119-122).

### L11. Reading order is the same on phone and wide
The order is: sheet title, summary line, model list, open editor, then the bar. A phone stacks what a wide screen puts side by side and changes nothing else. A control never moves from the start of the page to the end of it between widths.
- Bad: "Add a model" is a select at the foot of the rail on a wide screen (shot `vellum-1280-scrolled.png`) and a select under the jump row on a phone (shot `cov-390.png`). It is the main action of the view and is not a button in either place.
- Good: the view tabs (Gathering, Campaign, Roster, Play) keep one order and place (builder-tab.js:825-829).

### L12. The print view is controls, then the page
The Roster view is one strip of controls at most 70rem wide (format, options, Print) and then the page preview. The preview starts at most 340 px from the top on a wide screen. Nothing above the preview repeats what the page prints.
- Bad: toolbar, totals bar, view tabs, head with figures, Sheet / List / Cards, then a strip that repeats name, models, obols and limit; the page starts at about 460 px (shot `es-list-1280.png`).
- Good: "Before you print" names paper, margins and scale in one line (messages.js:424-426).

### L13. Text is never cut and nothing scrolls sideways
No `text-overflow: ellipsis`, no clipped `nowrap`. Text wraps. A page never scrolls sideways. Sideways scrollers are allowed by name only: the model jump row, the compare table, the print preview.
- Bad: `.bd-bar{white-space:nowrap;overflow:hidden}` (design-v5.css:1099) cuts the totals when they do not fit. Ellipsis at design-v5.css:78 and :238.
- Good: REVIEW-CHECKLIST.md:69 already requires it for the picker and the Library.

### L14. Three weights of text per row
A row has at most three levels: its name (display face), its numbers (bold, lining figures), its notes (text face). Small capitals are for section headings only.
- Bad: a model card's first 120 px uses blackletter (name), small caps (Keyword), small caps bold (Bone), small caps (stat labels), bold figures (stats) and regular (obols): six treatments (shot `ui-vellum-1280-builder.png`).

### C1. One filled action per view
At most one `class="primary"` (solid fill) per view, dialog or step, and only for the main next step. Destructive confirm buttons are the only other filled ones, and only in dialogs. Everything else is outlined (`secondary`) or text (`quiet`, `link`). Navigation entries ("After the battle...", "Edit gathering", "Add...", "Load sample", "Import") are quiet or outlined, never filled. The header Print is outlined except in the print queue. A selected, current or count state is drawn with a line and weight, never a fill. Panels, chips and badges do not carry a background tint just to look like buttons.
- Bad: "After the battle..." as `primary` beside the draft bar's Save changes; the selected view tab as a bone block; "30 obols" as a bone chip.
- Good: Start campaign is the only filled control on the unstarted Campaign view.
- Test: `tests/clarity.test.js` (C1) caps the `primary` literals per template file.

---

## B. Numbers

### N1. A number has its unit or its label, every time
No bare figure. Write the unit ("10 obols") or put the figure under a column head that names it.
- Bad: a chip shows the cost as a bare small number, "Blade 10" (builder-tab.js:1212). The rail shows "Familiar 45" (shot `ui-vellum-1280-builder.png`).
- Good: "Sell for {n} obols" (messages.js:161); "{n} of {total} left" (messages.js:216).

### N2. A limit is shown as used of limit, then what is left or over in words
- Good: "345 of 300 obols ... Over" (builder-tab.js:811, :816); "{n} over the {total} allowed" (messages.js:217).
- Bad: "Mana points split: 3 of 5." (messages.js:809) gives the two numbers and does not say that 2 are still to assign.

### N3. A total shows its sum
Where a total is built from parts, the parts are one line next to it: "Skeletal Husk 80 + weapons 10 + armour 20 = 110 obols". The open editor has this line at the top (L7). The folded row has the total only.
- Bad: the card shows "110 obols" and nothing else (builder-tab.js:1168). The player adds the chips up to check it.
- Good: Model improvements, "Every number with the changes behind it" (messages.js:584), and the ledger's Base, Changes, Total columns (messages.js:679-681).

### N4. A number that is a roll says so
A target number is written with its "+" and its stat name. A pair of numbers names both halves the first time it appears on a screen.
- Good: "Violence 6+" (builder-tab.js:1062, `target`).
- Bad: "Damage 1/3" (builder-picker.js:83; rulehelp.js:24). The card labels the pair "DAMAGE G / H" (i18n.js:48); the app never says which number is which. Fix: the term box for Damage (S1) gives both names from the rulebook.

### N5. One name for one figure
The same quantity has the same label on every screen and on paper. Two different quantities never share a label.
- Bad: the roster prints the first-build budget of 300 under "DEPLOYMENT LIMIT" (i18n.js:106; value from builder/appjson.js:288) while the head shows "Deployment limit 350" (builder-tab.js:915). Both are on screen at once (shot `es-list-1280.png`). This is already in the UI ledger as an open item.
- Bad: one total is "Obols spent" (messages.js:57), "Model value" (:58), "GATHERING TOTAL" (i18n.js:109) and "obols fielded" (messages.js:823).

### N6. Signed changes, plain totals
A change is signed ("+10 obols", "-5 obols"). A total is not. Zero cost is the word "free", never "0" and never a dash.
- Good: "+{n} obols." / "-{n} obols." / "No change in cost." (messages.js:117-119); "free" (:219).
- Bad: `none: "—"` (messages.js:598) and `free: "—"` (i18n.js:124) show a dash where a value is absent. Write "none" or "no cost".

---

## C. Words

### W1. One word for one thing (glossary)
Each game thing and each app thing has one English word and one Spanish word, listed in `docs/builder/research/i18n-es.md`. A key that repeats another key's meaning is deleted.
- Bad, English: "fielded" (messages.js:529, :823), "Field" (:555), "deploy" (:559), "Deployed" (:713) for one action. "Markets" (:639) and "the Bazaar" (:114, :640) for one place. "warnings" in the builder (:62) and "problems" on the sheet (i18n.js:142). "Unassigned" (:577) and "stash" (:113, :163) for things no model carries.
- Bad, Spanish: "Resumen" is the Summary (messages.js:69), the List print format (:87) and a badge (:408). "cumplidas" (messages.js:569) and "completadas" (i18n.js:153) for completed ambitions. Move is "M" (i18n.js:36, :132) and "Movimiento" (messages.js:467, :691).
- Bad, duplicates: `invalidDie` (messages.js:696) and `diceInvalid` (:715) are one sentence with two Spanish verbs; `pickerNone` (:110) and `noMatches` (:174).
- Good: "Séquito", "óbolos", "Guarida" follow the Spanish book everywhere (messages.js:1-12).

### W2. Remove, Delete, Discard, Clear each mean one thing
Remove: take a thing off its owner; the thing still exists. Delete: destroy a saved gathering. Discard: drop unsaved work or an item for good. Clear: empty a list. A button uses the verb of its effect.
- Good: "Remove {name} from this gathering?" (messages.js:76); "Discard the unsaved changes to this gathering?" (:54); "Clear queue" (:441).
- Bad: Spanish "Quitar" is Remove (messages.js:75), Unpin (:124) and Clear (:443), and "Vaciar" is also Clear (:441).

### W3. Short sentences in the present tense, one instruction each
A sentence has at most 20 words. Use the active voice and "you" for the player. A hint has at most two sentences.
- Good: "Wrong email or password." (messages.js:284); "Choose a covenant." (:788).
- Bad: `removeHint` (messages.js:157) is two sentences of 28 and 17 words with a rule, an app convention and a disclaimer in one block. `syncNote` (:269) is one paragraph for three facts.

### W4. A rule claim cites its page, in one form
A sentence that states a rulebook rule ends with its page as "(p. 72)" or "(pp. 74-76)", with a space, in both languages. A sentence that states an app convention says so in its first words.
- Good: "Not a rulebook rule: the app keeps equipment here between models." (messages.js:164).
- Bad: three forms: "(pp.74-76)" (messages.js:78), "(p.72)" (:533), Spanish "(pp. 74-76)" (:78). Warnings cite no page at all (:787-838), so a player cannot check "Only 2 pieces of miscellaneous equipment." in the book.

### W5. Capitals are set by CSS, not typed
Strings are written in sentence case. Small capitals and capitals are a style. Titles in the blackletter face are Title Case, never all capitals (project rule).
- Bad: "BUILDER", "SUMMARY", "COVENANT", "PROFILE" (messages.js:407-416) and the roster labels "DEPLOYMENT LIMIT", "GATHERING TOTAL" (i18n.js:103-109) are typed in capitals, so code lowers them again (`tr("budget").toLowerCase()`, rosterlist.js:102).
- Good: "Deployment limit" (messages.js:59) with the small capitals from the stylesheet.

### W6. Counts go through `plural()`
Every count uses a "one|other" label and `plural()` (builder/messages.js:29). No second key for the singular, no ternary in a sentence, no "(s)".
- Good: `warningsAll` (messages.js:62); `libCount` (:348).
- Bad: key pairs `queueCount1` / `queueCountN` (messages.js:261-262), `printCard1` / `printCardN` (:322-323), `changesCount` / `changesCount1` (:661-662), `notLegal` / `notLegal1` (i18n.js:142-143); ternaries in 11 warnings (:801-835); Spanish " mano(s)" (:150).

### W7. A control says what it does to what
A button is a verb and its object. A select's first option names the choice. No button is a bare "OK", "More" or "Add…" where the object is not in the same line.
- Good: "Roll on the lair table" (messages.js:185); "Finish and log the battle" (:612); "Sell for {n} obols" (:161).
- Bad: "More" (messages.js:350), "Pick one…" (:187), "Add…" (:218), "Claim it" (:172), "Begin" (:605).

### W8. The app's own names stay out of the game's vocabulary
An app feature has a plain name that cannot be read as a game term, and it is the same in every string.
- Bad: "roster" is a print view (messages.js:84), a cost kind (:558) and the gathering itself (:551). "Keyword" names the Blood, Bone or Plasm choice (:206) and the type keywords such as Beast (:478), while the card prints the first as "AFF" (i18n.js:43). Decide one word with the rulebook and use it on the card too.

### W9. Spanish is written, not mapped
A Spanish string is a natural sentence with the Spanish book's terms. It keeps the same facts as the English one. Abbreviations are the Spanish book's.
- Good: "Quedan {n} de {total}" (messages.js:216).
- Bad: `violAbbr` and `rngdAbbr` are abbreviations in English ("Viol", "Rngd") and full words in Spanish ("Violencia", "A Distancia") (i18n.js:133-134), so the Spanish List needs wider columns. "Copiar copia" (messages.js:366).

---

## D. Messages

### M1. A problem is one sentence: who, what is wrong, with both numbers
A warning names the thing (the model's name is the group heading, so the sentence starts with the item or the count), states what is wrong and gives the number it has and the number allowed.
- Good: "Needs 3 hands; a model has 2." (messages.js:798); "3 traits; the most is 2." (:802); "355 obols fielded; the deployment limit is 350." (:823).
- Bad: "Every leader knows Summon." (messages.js:808) states the rule, not that this leader lacks it. "Only one suit of armour." (:799) does not say how many it has.

### M2. A problem says how to fix it when the fix is not obvious
- Good: "The treasury is at -20 obols. Sell something or undo a purchase to get back to 0 or more." (messages.js:830); "If the gathering is already built, start its campaign." (:822).
- Bad: "This model doesn't meet the requirements of {item}." (messages.js:794) does not say which requirement.

### M3. An option that breaks a rule shows one reason, once, on the option
The most relevant broken rule only: this model's first, then a gathering rule. A reason that every row shares is said once above the list.
- Good: the shared reason is lifted above the list (builder-picker.js:268-275); "Cairn-born only allows Bone models" on a disabled type (messages.js:774).
- Bad: a locked weapon gives its reason only as a hover `title` (builder-tab.js:1215), which a phone never shows.

### M4. An error says what happened, what is safe, and the next step
- Good: "Can't reach the sync server. Your data is safe on this device; try again later." (messages.js:282); "That backup can't be read, so nothing was imported. Paste the whole backup text and try again." (:377).
- Bad: "That didn't work:" (messages.js:718); "The server refused this request." (:286); "Something about this model breaks the rules." (:842); "Technical detail: {error}" with a build command shown to players (:339).

### M5. A confirm names the thing and what is lost; its button names the action and the thing
Ask only when Undo cannot bring the thing back in one step, or when more than the thing itself is lost. Cancel has the focus.
- Good: "Remove {name} from this gathering?" then "Its treasures and gear ({items}) go to the stash." (messages.js:76-77); "What it already applied stays." (:610); Cancel has the focus on a destructive confirm (dialog.js:51).
- Bad: "Delete this gathering?" with the button "Delete" (messages.js:177-178; builder-tab.js:161) names neither the gathering nor its size. "Reset game?" is built by adding "?" to the button label (builder-tab.js:432) and does not say that HP, AP and the turn count go back to the start.

### M6. An empty state says what belongs here and gives the one action that fills it
- Good: "The queue is empty. Add cards from the Library, or with Add cards to queue on a gathering." (messages.js:444); "Nothing kept. Taking equipment off a model offers to keep it here." (:166).
- Bad: "None yet" (messages.js:102) in every empty list; "No battles yet." (:599).

### M7. One status, one place
A change is confirmed in one place: the toast for an action, the totals bar for validity. The same event is not also a line in the head.
- Bad: a covenant change writes a 4-line green paragraph into the head (messages.js:736-745; shot `cov-390.png`) that stays until the next action and pushes the model list down 110 px on a phone.
- Good: "Changes saved." (messages.js:55); the delete toast with Undo (:669-671).

---

## E. Terms and symbols

### S1. Every game term unfolds in place, and the box is headed by the term
A stat label, a keyword, a number label (Damage, Channel, Armour) and every item name is a button. A tap opens its rule text in the flow, headed "term · kind, cost": "Blade · melee weapon, 10 obols". One function writes every box. Nothing is hover-only.
- Good: chips unfold their rule (builder-tab.js:1218-1221; builder/rulehelp.js:18-33).
- Bad: the opened text has no head and no kind (builder-tab.js:1221). Stat labels (AP, Move, Violence, Ranged, HP, :1126-1130) and the covenant's own rule are not terms; the covenant rule is readable only in the Library.

### S2. An abbreviation is spelled out where there is room
Screens use full words. An abbreviation is allowed only in a table head or a stat cell, and then it is the rulebook's abbreviation and is a term (S1).
- Bad: the Spanish stat strip mixes "PA", "M", "Violencia", "A Distancia", "HP" (i18n.js:131-135). "CH" for channelling on the roster (i18n.js:140; warband.js:363) is in no legend. The labels "R" and "D" (i18n.js:128, :130) are defined and used nowhere: delete them.
- Good: the picker writes "Attacks", "Damage", "Range" in full (messages.js:147-149).

### S3. A symbol or its word, never both, and a symbol explains itself
On screen a symbol is a named button (S1). On paper a legend line lists every symbol the page uses.
- Good: the Sheet and the List print a legend (warband.js:507; rosterlist.js:121).
- Bad: the legend lists five symbols; the abbreviation "CH" printed beside a spell (warband.js:363) is not in it.

### S4. Status is a drawn icon plus words, never a glyph or a colour alone
- Good: the problems button is the triangle icon plus the count, with the full sentence as its name (builder-tab.js:820).
- Bad: "⚠" typed into a string (i18n.js:142-143); "✓ ×3" in an option label (builder-campaign.js:392); "▲" and "▼" for a raised or lowered stat (warband.js:579) with no words.

### S5. Official names only
Models, traits, spells, weapons and treasures show the rulebook's name (English) or the Spanish book's name. Where the Companion App differs, the rulebook wins (project rule). Free text is only for the gathering's name, a model's name and the lair's name.
- Good: item names come from the card rows (messages.js:9-10).

---

## F. Print

### P1. Paper says only what a player needs at the table
No app chrome, no validity sentence when the gathering is legal. An illegal gathering prints one line that says so.
- Good: "Not a legal gathering ({n} problems)" (i18n.js:142).

### P2. Paper uses the screen's words
A label on the Sheet, the List and the cards is the same word as on screen (N5, W1). Stats print as effective values.
- Bad: "MODEL COST" on paper (i18n.js:111) and "obols" after a number on screen; "DEPLOYMENT LIMIT" for the first-build budget (N5).

### P3. Text on paper is never cut and never under 6 pt
The fitter steps the type down and then adds a page. It does not ellipsise. (P2 of the roster print plan did this for the Sheet; keep it as a rule for every new print format.)

---

## G. Ornament

### D1. No em dash in interface text; no typed ornament
- Bad: "by Peter Vigors — linktr.ee/owlshield" (messages.js:341); the dash as an empty value (N6).

### D2. Every element carries information
A meter, a badge or a rule line stays only if removing it loses a fact. A figure that is already a number does not also get a meter.
- Bad: the 60 px meter beside "345 of 300 obols Over" in the bar (builder-tab.js:811) and again in the head (:912) repeats the number.

### D3. No all-capitals microtext for content
Badges and tags that carry content ("close match", "covenant") are sentence case at the text size. (W5 covers how capitals are made.)
- Bad: the import badges (messages.js:407-416).

### C8. One look per menu level
Nesting shows in placement and in style; two levels never share a look.
1. Section nav (Gatherings / Cards): header only, largest words; the open one is an ink-outlined tab with its two top corners cut, open at the bottom, standing on the header rule (Epitaph, 2026-12-07; was a 2 px bar).
2. View tabs (Gathering / Campaign / Roster / Play): inside the gathering, directly under its head; a row of smaller words over a soft rule, the open one an ink cut-corner cell with white bold words (Epitaph, 2026-12-07; was a boxed row with a bone outline). The ink cell is a state, not an action, and is the one fill C1 allows outside actions.
3. Switches (Sheet / List / Cards, Library / Print queue): small words divided by slashes, next to their content; the open one underlined as text. No box, no bar.
- The models list beside the cards is contents, not a menu: no box, a left rule, a thick left mark on the card in view; it never uses a tab's outline or bar. One primary navigation: the header.
- Steps (after the battle) are numbered with a rule on top; the open one is bold and bone. Filters (picker kinds) are separate outlined chips.
- All keep a 44 px target, role/aria state, and no fill (C1) except the open view tab's ink cell. Bad: the same bold word with a bar at the header, the view tabs, the roster switch and the picker.
